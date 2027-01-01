import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { ClinicModel } from '../src/modules/clinics/clinic.model.js';
import { DoctorModel } from '../src/modules/doctors/doctor.model.js';
import { saveDemoClinic } from '../src/modules/demo/demo.service.js';
import { TokenModel } from '../src/modules/queue/token.model.js';
import { StaffModel } from '../src/modules/staff/staff.model.js';
import { useTestDb } from './helpers/db.js';

useTestDb();

const SECRET = 'a-secret-that-only-the-two-hosts-know';
env.ORIGIN_SECRET = SECRET;
const app = createApp();

const signIn = (visitor: string, password: string, secret?: string) => {
  const req = request(app).post('/api/auth/login').set('X-Forwarded-For', visitor);
  if (secret) void req.set('X-Origin-Secret', secret);
  return req.send({ email: 'desk@aarogya.example', password });
};

describe('requests that do not come through the website', () => {
  it('are refused, with no secret and with a wrong one', async () => {
    for (const secret of [undefined, 'a guess']) {
      const res = await signIn('203.0.113.1', 'nope', secret);

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('WRONG_ADDRESS');
    }
  });

  it('can still ask whether the server is up', async () => {
    const res = await request(app).get('/api/health');

    expect(res.body.status).toBe('ok');
  });
});

it('counts tries for each visitor, whatever hosts are on the way', async () => {
  const fromHome = (host: number) => signIn(`203.0.113.7, 10.0.0.${host}`, 'nope', SECRET);
  for (let i = 0; i < 10; i++) expect((await fromHome(i)).status).toBe(401);

  expect((await fromHome(10)).status).toBe(429);
  expect((await signIn('203.0.113.8, 10.0.0.1', 'nope', SECRET)).status).toBe(401);
});

describe('the demo clinic', () => {
  const demo = { password: 'waitroam-demo', withAdmin: false };
  beforeAll(() => saveDemoClinic(demo));

  it('has six weeks of visits and no admin', async () => {
    const tokens = await TokenModel.distinct('day');
    const roles = await StaffModel.distinct('role');

    expect(tokens.length).toBe(36);
    expect(roles.sort()).toEqual(['doctor', 'reception']);
  });

  it('is put back as it was, and adds nothing twice', async () => {
    const count = () =>
      Promise.all([
        ClinicModel.countDocuments(),
        DoctorModel.countDocuments(),
        StaffModel.countDocuments(),
        TokenModel.countDocuments(),
      ]);
    const before = await count();
    const signedIn = await signIn('203.0.113.20', demo.password, SECRET);
    const changed = await request(app)
      .put('/api/auth/password')
      .set('X-Origin-Secret', SECRET)
      .set('Cookie', signedIn.headers['set-cookie']!)
      .send({ current: demo.password, next: 'only-i-know-this' });
    expect(changed.status).toBe(200);
    expect((await signIn('203.0.113.21', demo.password, SECRET)).status).toBe(401);

    await saveDemoClinic(demo);

    expect((await signIn('203.0.113.22', demo.password, SECRET)).status).toBe(200);
    expect(await count()).toEqual(before);
  });
});
