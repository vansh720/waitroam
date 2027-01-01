import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { ClinicModel } from '../src/modules/clinics/clinic.model.js';
import { StaffModel } from '../src/modules/staff/staff.model.js';
import { useTestDb } from './helpers/db.js';
import { createClinic, PASSWORD, signedIn } from './helpers/factory.js';

useTestDb();

const app = createApp();
type Clinic = Awaited<ReturnType<typeof createClinic>>;
type Agent = Awaited<ReturnType<typeof signedIn>>;
let north: Clinic;
let south: Clinic;
let admin: Agent;

beforeAll(async () => {
  north = await createClinic('north');
  south = await createClinic('south');
  admin = await signedIn(app, 'admin@north.example');
});

const signIn = (email: string, password: string) =>
  request(app).post('/api/auth/login').send({ email, password });

const newDoctor = {
  name: 'Dr. Imran Qureshi',
  speciality: 'Skin specialist',
  room: 'Room 2',
  minutesPerPatient: 8,
};

describe('a new clinic', () => {
  const form = (changes: object = {}) => ({
    clinic: { name: 'Café Santé, Jaipur', address: 'MI Road', timezone: 'Asia/Calcutta' },
    doctor: newDoctor,
    admin: { name: 'Meera Nair', email: 'Meera@clinic.example', password: 'a-good-password' },
    ...changes,
  });
  const setUp = (changes?: object) => request(app).post('/api/clinics').send(form(changes));
  const person = (email: string) => ({ name: 'Somebody', email, password: 'a-good-password' });

  it('is ready to give its first token, with its admin signed in', async () => {
    const agent = request.agent(app);
    const { body } = await agent.post('/api/clinics').send(form()).expect(201);
    expect(body.staff).toMatchObject({
      name: 'Meera Nair',
      email: 'meera@clinic.example',
      role: 'admin',
      clinic: { name: 'Café Santé, Jaipur', slug: 'cafe-sante-jaipur', timezone: 'Asia/Calcutta' },
    });

    const { queues } = (await agent.get('/api/queues').expect(200)).body;
    expect(queues).toHaveLength(1);
    await request(app)
      .post('/api/patient/clinics/cafe-sante-jaipur/tokens')
      .send({ doctorId: queues[0].doctor.id, name: 'First', phone: '9876543210' })
      .expect(201);
  });

  it('gets its own link when the name is used or has no Latin letters', async () => {
    const slug = async (name: string, email: string) =>
      (await setUp({ clinic: { name }, admin: person(email) }).expect(201)).body.staff.clinic.slug;

    expect(await slug('Cafe Sante Jaipur', 'a@clinic.example')).toBe('cafe-sante-jaipur-2');
    expect(await slug('आरोग्य क्लिनिक', 'b@clinic.example')).toBe('clinic');
    expect(await slug('स्वास्थ्य', 'c@clinic.example')).toBe('clinic-2');
  });

  it('names the wrong fields', async () => {
    const { body } = await setUp({
      clinic: { name: ' ', timezone: 'Mars/Base' },
      doctor: { ...newDoctor, minutesPerPatient: 0 },
      admin: { name: 'X', email: 'nope', password: 'short' },
    }).expect(400);
    expect(Object.keys(body.error.fields).sort()).toEqual([
      'admin.email',
      'admin.password',
      'clinic.name',
      'clinic.timezone',
      'doctor.minutesPerPatient',
    ]);
  });

  it('leaves nothing behind when the email has a login already', async () => {
    const before = await ClinicModel.countDocuments();
    const { body } = await setUp({ admin: person('desk@north.example') }).expect(409);
    expect(body.error.fields).toEqual({ 'admin.email': 'This email already has a login' });
    expect(await ClinicModel.countDocuments()).toBe(before);
    await signIn('desk@north.example', PASSWORD).expect(200);
  });
});

describe('the clinic', () => {
  it('can change its name, and keeps its link', async () => {
    const { body } = await admin
      .patch('/api/clinics/mine')
      .send({ name: 'North Star', address: '12 Hill Road' })
      .expect(200);
    expect(body.clinic).toMatchObject({
      name: 'North Star',
      slug: 'north',
      address: '12 Hill Road',
    });
    await admin.patch('/api/clinics/mine').send({ name: '' }).expect(400);
  });
});

describe('doctors', () => {
  it('get the next free letter and can be changed', async () => {
    const { body } = await admin.post('/api/doctors').send(newDoctor).expect(201);
    expect(body.doctor).toMatchObject({ ...newDoctor, prefix: 'B', isActive: true });

    const changed = await admin
      .patch(`/api/doctors/${body.doctor.id}`)
      .send({ room: 'Room 5' })
      .expect(200);
    expect(changed.body.doctor).toMatchObject({ name: newDoctor.name, room: 'Room 5' });
  });

  it('pass a new name on to their login', async () => {
    await admin.patch(`/api/doctors/${north.doctor.id}`).send({ name: 'Dr. New Name' }).expect(200);
    const doctor = await signedIn(app, 'doctor@north.example');
    expect((await doctor.get('/api/auth/me')).body.staff.name).toBe('Dr. New Name');
  });

  it('are turned off only when nobody is in line, and then take no tokens', async () => {
    const path = `/api/doctors/${north.doctor.id}`;
    const line = `/api/queues/${north.doctor.id}`;
    const { body } = await admin.post(`${line}/tokens`).send({ name: 'Ravi' }).expect(201);

    const refused = await admin.patch(path).send({ isActive: false }).expect(409);
    expect(refused.body.error.code).toBe('DOCTOR_HAS_PATIENTS');

    await admin.post(`/api/tokens/${body.tokenId}/cancel`).expect(200);
    await admin.patch(path).send({ isActive: false }).expect(200);
    await admin.post(`${line}/tokens`).send({ name: 'Ravi' }).expect(404);
    const { doctors } = (await admin.get('/api/doctors')).body;
    expect(doctors.find(({ prefix }: { prefix: string }) => prefix === 'A').isActive).toBe(false);

    await admin.patch(path).send({ isActive: true }).expect(200);
  });
});

describe('the team', () => {
  const add = (body: object) => admin.post('/api/staff').send({ password: PASSWORD, ...body });

  it('gets new people, who can sign in', async () => {
    await add({ role: 'reception', name: 'Pooja', email: 'pooja@north.example' }).expect(201);
    await signIn('pooja@north.example', PASSWORD).expect(200);

    const { body } = await add({
      role: 'doctor',
      doctorId: north.doctor.id,
      email: 'second@north.example',
    }).expect(201);
    expect(body.staff).toMatchObject({ name: 'Dr. New Name', role: 'doctor' });
    expect(JSON.stringify((await admin.get('/api/staff')).body)).not.toMatch(/passwordHash|\$2/);
  });

  it('refuses a used email, a weak password and a doctor of another clinic', async () => {
    const used = await add({ role: 'admin', name: 'X', email: 'DESK@south.example' }).expect(409);
    expect(used.body.error.fields.email).toBe('This email already has a login');
    await add({ role: 'admin', name: 'X', email: 'x@north.example', password: '1234567' }).expect(
      400,
    );
    // 25 Hindi letters are 75 bytes, and bcrypt would ignore the last three.
    const long = 'क'.repeat(25);
    await add({ role: 'admin', name: 'X', email: 'x@north.example', password: long }).expect(400);
    await add({ role: 'doctor', doctorId: south.doctor.id, email: 'x@north.example' }).expect(404);
    await add({ role: 'owner', name: 'X', email: 'x@north.example' }).expect(400);
  });

  it('a new password ends the open sessions', async () => {
    const desk = await signedIn(app, 'desk@north.example');
    await admin
      .put(`/api/staff/${north.reception.id}/password`)
      .send({ password: 'another-password' })
      .expect(204);
    await desk.get('/api/auth/me').expect(401);
    await signIn('desk@north.example', PASSWORD).expect(401);
    await signIn('desk@north.example', 'another-password').expect(200);
  });

  it('a removed person is signed out at once, and the email is free again', async () => {
    const pooja = await signedIn(app, 'pooja@north.example');
    const { _id } = (await StaffModel.findOne({ email: 'pooja@north.example' }))!;
    await admin.delete(`/api/staff/${_id}`).expect(204);
    await pooja.get('/api/queues').expect(401);
    await add({ role: 'reception', name: 'Pooja', email: 'pooja@north.example' }).expect(201);
  });

  it('an admin cannot remove themselves, so a clinic always has one', async () => {
    await admin.delete(`/api/staff/${north.admin.id}`).expect(409);
    await admin
      .put(`/api/staff/${north.admin.id}/password`)
      .send({ password: PASSWORD })
      .expect(409);
  });
});

describe('your own password', () => {
  it('needs the current one, and signs you out everywhere else', async () => {
    const here = await signedIn(app, 'doctor@south.example');
    const elsewhere = await signedIn(app, 'doctor@south.example');
    const change = (current: string) =>
      here.put('/api/auth/password').send({ current, next: 'my-new-password' });

    const wrong = await change('not-it').expect(400);
    expect(wrong.body.error.fields).toHaveProperty('current');
    await change(PASSWORD).expect(200);
    await here.get('/api/auth/me').expect(200);
    await elsewhere.get('/api/auth/me').expect(401);
  });

  it('keeps people signed in who were added before passwords had a version', async () => {
    await StaffModel.collection.updateOne(
      { email: 'desk@south.example' },
      { $unset: { sessionVersion: 1 } },
    );
    const desk = await signedIn(app, 'desk@south.example');
    await desk.get('/api/auth/me').expect(200);
  });
});

describe('only the admin of the same clinic', () => {
  it.each(['desk@south.example', 'doctor@north.example'])('%s is refused', async (email) => {
    const agent = await signedIn(app, email);
    await agent.get('/api/staff').expect(403);
    await agent.post('/api/staff').send({}).expect(403);
    await agent.post('/api/doctors').send(newDoctor).expect(403);
    await agent.patch(`/api/doctors/${north.doctor.id}`).send({ room: 'X' }).expect(403);
    await agent.patch('/api/clinics/mine').send({ name: 'X' }).expect(403);
  });

  it('cannot reach into another clinic', async () => {
    await admin.patch(`/api/doctors/${south.doctor.id}`).send({ room: 'X' }).expect(404);
    await admin.delete(`/api/staff/${south.reception.id}`).expect(404);
    const password = { password: 'another-password' };
    await admin.put(`/api/staff/${south.reception.id}/password`).send(password).expect(404);
    await signIn('desk@south.example', PASSWORD).expect(200);
  });
});
