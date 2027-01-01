import request from 'supertest';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { removeOldPatientDetails } from '../src/modules/queue/cleanup.js';
import { TokenModel } from '../src/modules/queue/token.model.js';
import { useTestDb } from './helpers/db.js';
import { createClinic, signedIn } from './helpers/factory.js';

useTestDb();

const app = createApp();
let desk: Awaited<ReturnType<typeof signedIn>>;
const doctorIds: Record<string, string> = {};

beforeAll(async () => {
  for (const slug of ['north', 'south', 'east', 'west', 'night']) {
    doctorIds[slug] = (await createClinic(slug)).doctor._id.toString();
  }
  desk = await signedIn(app, 'desk@north.example');
});

afterEach(() => {
  vi.useRealTimers();
});

const join = (slug: string, name: string, phone: string) =>
  request(app)
    .post(`/api/patient/clinics/${slug}/tokens`)
    .send({ doctorId: doctorIds[slug], name, phone });
const view = (publicId: string) => request(app).get(`/api/patient/tokens/${publicId}`);

describe('a visit from the QR code to the room', () => {
  it('follows the patient through the line', async () => {
    const clinic = await request(app).get('/api/patient/clinics/north');
    expect(clinic.body.doctors[0]).toMatchObject({ name: 'Doctor north', ahead: 0 });

    const ravi = (await join('north', 'Ravi Kumar', '9876500001').expect(201)).body.publicId;
    const meena = (await join('north', 'Meena Das', '9876500002').expect(201)).body.publicId;

    const waiting = (await view(meena)).body.token;
    expect(waiting).toMatchObject({
      code: 'A-2',
      status: 'waiting',
      nowServing: null,
      ahead: ['A-1'],
      place: { ahead: 1, waitMinutes: 8 },
    });

    // Ravi is called, does not come, and is marked as missed.
    const next = `/api/queues/${doctorIds.north}/next`;
    const { serving } = (await desk.post(next).send({ current: null })).body.queue;
    expect((await view(ravi)).body.token.status).toBe('serving');
    expect((await view(meena)).body.token).toMatchObject({ nowServing: 'A-1', ahead: [] });

    await desk.post(`/api/tokens/${serving.id}/missed`).expect(200);
    expect((await view(ravi)).body.token).toMatchObject({ status: 'missed', place: { ahead: 1 } });

    const back = await request(app).post(`/api/patient/tokens/${ravi}/rejoin`);
    expect(back.body.token).toMatchObject({ status: 'waiting', ahead: ['A-2'] });

    const cancelled = await request(app).post(`/api/patient/tokens/${ravi}/cancel`);
    expect(cancelled.body.token).toMatchObject({ status: 'cancelled', place: null });
  });

  it('lets a called patient ask for more time once', async () => {
    const [first] = await Promise.all(
      [1, 2, 3, 4].map((n) => join('west', `Patient ${n}`, `987658888${n}`).expect(201)),
    );
    const west = await signedIn(app, 'desk@west.example');
    const next = `/api/queues/${doctorIds.west}/next`;
    const call = async (current: string | null) =>
      (await west.post(next).send({ current }).expect(200)).body.queue;

    let queue = await call(null);
    const id = queue.serving.publicId;
    expect(first!.body.publicId).toHaveLength(16);
    expect((await view(id)).body.token.canDelay).toBe(true);

    const delayed = await request(app).post(`/api/patient/tokens/${id}/delay`).expect(200);
    expect(delayed.body.token).toMatchObject({ status: 'waiting', place: { ahead: 2 } });

    // Two others go first, then the same patient is called again.
    queue = await call(null);
    queue = await call(queue.serving.id);
    queue = await call(queue.serving.id);
    expect(queue.serving.publicId).toBe(id);
    expect((await view(id)).body.token.canDelay).toBe(false);
    const again = await request(app).post(`/api/patient/tokens/${id}/delay`).expect(409);
    expect(again.body.error.code).toBe('ALREADY_DELAYED');
  });

  it("never shows another patient's details", async () => {
    await join('south', 'Private Person', '9876511111').expect(201);
    const mine = (await join('south', 'Me', '9876522222').expect(201)).body.publicId;

    const pages = [await view(mine), await request(app).get('/api/patient/clinics/south')];

    for (const page of pages) {
      expect(JSON.stringify(page.body)).not.toMatch(/Private Person|98765|phone|patientName/);
    }
  });
});

describe('the waiting room TV', () => {
  const board = async () => (await request(app).get('/api/patient/clinics/tv/board')).body;

  it('shows who goes in and who is next, by code only', async () => {
    const tv = await createClinic('tv');
    doctorIds.tv = tv.doctor._id.toString();
    const room = { doctor: { name: 'Doctor tv', room: 'Room 1' }, breakUntil: null };
    expect(await board()).toMatchObject({
      clinic: { id: tv.clinic._id.toString(), name: 'Clinic tv' },
      rooms: [{ ...room, serving: null, next: [] }],
    });

    for (let n = 1; n <= 6; n++) await join('tv', 'Private Person', `987657777${n}`).expect(201);
    const login = await signedIn(app, 'desk@tv.example');
    const next = `/api/queues/${doctorIds.tv}/next`;
    const { serving } = (await login.post(next).send({ current: null })).body.queue;

    const called = await board();
    expect(called.rooms).toMatchObject([
      { ...room, serving: { code: 'A-1' }, next: ['A-2', 'A-3', 'A-4', 'A-5'] },
    ]);
    expect(JSON.stringify(called)).not.toMatch(/Private Person|98765|phone|patientName/);

    // Calling again keeps the code but tells the TV to draw attention to it.
    await login.post(`/api/tokens/${serving.id}/call-again`).expect(200);
    const again = (await board()).rooms[0].serving;
    expect(again.code).toBe('A-1');
    expect(again.calledAt > called.rooms[0].serving.calledAt).toBe(true);
  });

  it('answers 404 for a clinic that does not exist', async () => {
    await request(app).get('/api/patient/clinics/nowhere/board').expect(404);
  });
});

describe('limits', () => {
  it('allows three open tokens per phone, however the number is written', async () => {
    await join('east', 'Child one', '9876533333').expect(201);
    await join('east', 'Child two', '+91 98765 33333').expect(201);
    await join('east', 'Parent', '098765-33333').expect(201);

    const fourth = await join('east', 'One more', '9876533333');

    expect(fourth.status).toBe(409);
    expect(fourth.body.error.code).toBe('TOO_MANY_TOKENS');
  });

  it("cannot join another clinic's doctor", async () => {
    await request(app)
      .post('/api/patient/clinics/east/tokens')
      .send({ doctorId: doctorIds.south, name: 'X', phone: '9876544444' })
      .expect(404);
  });

  it('answers 404 for a link that does not exist', async () => {
    await view('not-a-real-link').expect(404);
    await request(app).get('/api/patient/clinics/nowhere').expect(404);
  });

  it('only lets a missed patient rejoin', async () => {
    const id = (await join('east', 'Waiting', '9876555555')).body.publicId;

    await request(app).post(`/api/patient/tokens/${id}/rejoin`).expect(409);
  });
});

describe('the next day', () => {
  it('starts again at one, closes old tokens and removes personal details', async () => {
    // A past date, so the tokens from the tests above are not older than this one.
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-06-01T18:00:00Z') });
    const old = (await join('night', 'Kavita Joshi', '9876566666').expect(201)).body.publicId;

    // 23:40 in India is still the same day.
    expect(await removeOldPatientDetails(new Date('2026-06-01T18:10:00Z'))).toBe(0);

    // 00:30 in India is the next day, while it is still 1 June in UTC.
    vi.setSystemTime(new Date('2026-06-01T19:00:00Z'));
    expect((await view(old)).body.token).toMatchObject({ code: 'A-1', status: 'expired' });
    await request(app).post(`/api/patient/tokens/${old}/cancel`).expect(409);

    const fresh = (await join('night', 'New patient', '9876577777').expect(201)).body.publicId;
    expect((await view(fresh)).body.token).toMatchObject({ code: 'A-1', ahead: [] });

    expect(await removeOldPatientDetails()).toBe(1);
    const saved = await TokenModel.find({ doctor: doctorIds.night }).sort({ day: 1 }).lean();
    expect(saved[0]).not.toHaveProperty('patientName');
    expect(saved[0]).not.toHaveProperty('phone');
    expect(saved[1]).toMatchObject({ patientName: 'New patient', phone: '9876577777' });
  });
});
