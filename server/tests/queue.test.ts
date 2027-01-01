import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { DoctorModel } from '../src/modules/doctors/doctor.model.js';
import { TokenModel } from '../src/modules/queue/token.model.js';
import { useTestDb } from './helpers/db.js';
import { createClinic, signedIn } from './helpers/factory.js';

useTestDb();

const app = createApp();
type Agent = Awaited<ReturnType<typeof signedIn>>;
type Item = { id: string; code: string };

let desk: Agent;
let doctorLogin: Agent;
let outsider: Agent;
let clinic: Awaited<ReturnType<typeof createClinic>>;
let doctorId: string;
let prefix = 'B'.charCodeAt(0);

beforeAll(async () => {
  clinic = await createClinic('north');
  await createClinic('south');
  desk = await signedIn(app, 'desk@north.example');
  doctorLogin = await signedIn(app, 'doctor@north.example');
  outsider = await signedIn(app, 'desk@south.example');
});

// Each test gets its own doctor, so every line starts empty.
beforeEach(async () => {
  const doctor = await DoctorModel.create({
    clinic: clinic.clinic._id,
    name: 'Test doctor',
    speciality: 'Skin',
    room: 'Room 2',
    prefix: String.fromCharCode(prefix++),
    minutesPerPatient: 6,
  });
  doctorId = doctor._id.toString();
});

const add = (body: object = {}) =>
  desk.post(`/api/queues/${doctorId}/tokens`).send({ name: 'Om Prakash', ...body });
const next = (current: string | null, agent = desk) =>
  agent.post(`/api/queues/${doctorId}/next`).send({ current });
const act = (id: string, action: string, body = {}) =>
  desk.post(`/api/tokens/${id}/${action}`).send(body);

async function addMany(count: number) {
  let queue;
  for (let i = 0; i < count; i++) queue = (await add().expect(201)).body.queue;
  return queue as { waiting: Item[] };
}
const line = (items: Item[]) => items.map((item) => Number(item.code.split('-')[1]));

describe('adding a walk-in', () => {
  it('gives the next number with a wait time', async () => {
    await add().expect(201);
    const res = await add({ phone: '+91 98765 43210', priority: false });

    expect(res.status).toBe(201);
    expect(res.body.queue.waiting[1]).toMatchObject({
      id: res.body.tokenId,
      code: expect.stringMatching(/^[A-Z]-2$/),
      patientName: 'Om Prakash',
      phone: '9876543210',
      source: 'walk_in',
      ahead: 1,
      waitMinutes: 6,
    });
  });

  it('never repeats or skips a number when 30 people are added at once', async () => {
    const results = await Promise.all(Array.from({ length: 30 }, () => add()));

    expect(results.every((res) => res.status === 201)).toBe(true);
    const saved = await TokenModel.find({ doctor: doctorId }).sort({ number: 1 }).lean();
    expect(saved.map(({ number }) => number)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
  });

  it('names what is wrong with the form', async () => {
    const res = await add({ name: '  ', phone: '12345' });

    expect(res.status).toBe(400);
    expect(res.body.error.fields).toEqual({
      name: 'Enter a name',
      phone: 'Enter a 10 digit mobile number',
    });
  });

  it('works without a phone number', async () => {
    const res = await add({ phone: '' });

    expect(res.body.queue.waiting[0].phone).toBeNull();
  });
});

describe('calling the next patient', () => {
  it('finishes the current visit and moves the line', async () => {
    await addMany(3);

    const first = (await next(null)).body.queue;
    expect(line([first.serving])).toEqual([1]);
    expect(line(first.waiting)).toEqual([2, 3]);
    expect(first).toMatchObject({ minutesPerPatient: 6, called: 1, serving: { secondsInside: 0 } });

    const second = (await next(first.serving.id)).body.queue;
    expect(line([second.serving])).toEqual([2]);
    expect(second.seen).toBe(1);
  });

  it('leaves the room empty after the last patient', async () => {
    await addMany(1);
    const { serving } = (await next(null)).body.queue;

    const res = await next(serving.id);

    expect(res.status).toBe(200);
    expect(res.body.queue).toMatchObject({ serving: null, waiting: [], seen: 1 });
  });

  it('calls one patient when "Next" is pressed many times at once', async () => {
    await addMany(5);
    const { serving } = (await next(null)).body.queue;

    const results = await Promise.all(Array.from({ length: 6 }, () => next(serving.id)));

    expect(results.map((res) => res.status).sort()).toEqual([200, 409, 409, 409, 409, 409]);
    const { queues } = (await desk.get('/api/queues')).body;
    const queue = queues.find((item: { doctor: Item }) => item.doctor.id === doctorId);
    expect(line([queue.serving])).toEqual([2]);
    expect(line(queue.waiting)).toEqual([3, 4, 5]);
  });

  it('does not call a second patient while one is inside', async () => {
    await addMany(3);
    await Promise.all([next(null), next(null), next(null)]);

    expect(await TokenModel.countDocuments({ doctor: doctorId, status: 'serving' })).toBe(1);
    expect((await next(null)).body.error.code).toBe('QUEUE_CHANGED');
  });

  it('takes a priority patient first', async () => {
    const { waiting } = await addMany(3);
    await act(waiting[2]!.id, 'priority', { priority: true }).expect(200);

    expect(line([(await next(null)).body.queue.serving])).toEqual([3]);
  });
});

describe('a missed turn', () => {
  it('can be called again, marked as missed and put back third in line', async () => {
    await addMany(5);
    const { serving } = (await next(null)).body.queue;

    const called = (await act(serving.id, 'call-again')).body.queue;
    expect(called.serving.callCount).toBe(2);

    const missed = (await act(serving.id, 'missed')).body.queue;
    expect(missed.serving).toBeNull();
    expect(line(missed.missed)).toEqual([1]);

    const back = (await act(serving.id, 'put-back')).body.queue;
    expect(back.missed).toEqual([]);
    expect(line(back.waiting)).toEqual([2, 3, 1, 4, 5]);
  });

  it('refuses a change that no longer makes sense', async () => {
    const { waiting } = await addMany(1);
    const id = waiting[0]!.id;

    for (const action of ['missed', 'put-back', 'call-again']) {
      expect((await act(id, action)).body.error.code).toBe('QUEUE_CHANGED');
    }
    await act(id, 'cancel').expect(200);
    await act(id, 'cancel').expect(409);
  });
});

describe('who can do what', () => {
  it('keeps clinics apart', async () => {
    const { waiting } = await addMany(1);

    await outsider.post(`/api/queues/${doctorId}/tokens`).send({ name: 'X' }).expect(404);
    await next(null, outsider).expect(404);
    await outsider.post(`/api/tokens/${waiting[0]!.id}/cancel`).expect(404);

    const { queues } = (await outsider.get('/api/queues')).body;
    expect(queues.map((item: { doctor: { name: string } }) => item.doctor.name)).toEqual([
      'Doctor south',
    ]);
  });

  it('lets a doctor run only their own queue', async () => {
    const ownId = clinic.doctor._id.toString();
    await desk.post(`/api/queues/${ownId}/tokens`).send({ name: 'Own patient' }).expect(201);
    const { waiting } = await addMany(1);

    const { queues } = (await doctorLogin.get('/api/queues')).body;
    expect(queues).toHaveLength(1);
    await doctorLogin.post(`/api/queues/${ownId}/next`).send({ current: null }).expect(200);

    await next(null, doctorLogin).expect(403);
    await doctorLogin.post(`/api/tokens/${waiting[0]!.id}/cancel`).expect(403);
    await doctorLogin.post(`/api/queues/${ownId}/tokens`).send({ name: 'X' }).expect(403);
  });

  it('needs a sign in', async () => {
    await request(app).get('/api/queues').expect(401);
    await request(app).post(`/api/queues/${doctorId}/next`).send({ current: null }).expect(401);
  });

  it('rejects an id that is not an id', async () => {
    await desk.post('/api/queues/abc/next').send({ current: null }).expect(400);
    await desk
      .post(`/api/queues/${doctorId}/next`)
      .send({ current: { $ne: null } })
      .expect(400);
  });
});

describe('taking a break', () => {
  const takeBreak = (body: object, agent = desk) =>
    agent.post(`/api/queues/${doctorId}/break`).send(body);

  it('ends the visit, moves every wait and lasts until the next call', async () => {
    await addMany(2);
    const { serving } = (await next(null)).body.queue;

    const { queue } = (await takeBreak({ minutes: 30, current: serving.id }).expect(200)).body;
    expect(queue).toMatchObject({ serving: null, seen: 1, waiting: [{ waitMinutes: 30 }] });
    expect(new Date(queue.breakUntil).getTime()).toBeGreaterThan(Date.now() + 29 * 60_000);

    const patient = await request(app).get(`/api/patient/tokens/${queue.waiting[0].publicId}`);
    expect(patient.body.token).toMatchObject({
      breakUntil: queue.breakUntil,
      place: { waitMinutes: 30 },
    });

    const called = (await next(null).expect(200)).body.queue;
    expect(called.breakUntil).toBeNull();
    const after = (await next(called.serving.id).expect(200)).body.queue;
    expect(after).toMatchObject({ serving: null, breakUntil: null });
  });

  it('can start before the first patient of the day', async () => {
    const { queue } = (await takeBreak({ minutes: 10, current: null }).expect(200)).body;
    expect(queue.newToken.waitMinutes).toBe(10);

    expect((await add()).body.queue.waiting[0].code).toMatch(/-1$/);
  });

  it('is refused when somebody has just been called in', async () => {
    await addMany(1);
    await next(null).expect(200);

    const res = await takeBreak({ minutes: 10, current: null });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('QUEUE_CHANGED');
  });

  it('needs a sensible length and the right doctor', async () => {
    await takeBreak({ minutes: 0, current: null }).expect(400);
    await takeBreak({ minutes: 500, current: null }).expect(400);
    await takeBreak({ minutes: 10, current: null }, doctorLogin).expect(403);
    await takeBreak({ minutes: 10, current: null }, outsider).expect(404);
  });
});
