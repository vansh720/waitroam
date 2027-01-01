import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { useTestDb } from './helpers/db.js';
import { createClinic, PASSWORD } from './helpers/factory.js';

useTestDb();

beforeAll(async () => {
  await createClinic('north');
  await createClinic('south');
});

describe('GET /api/doctors', () => {
  it('returns only the doctors of your own clinic', async () => {
    const agent = request.agent(createApp());
    await agent.post('/api/auth/login').send({ email: 'desk@north.example', password: PASSWORD });

    const res = await agent.get('/api/doctors');

    expect(res.status).toBe(200);
    expect(res.body.doctors.map((doctor: { name: string }) => doctor.name)).toEqual([
      'Doctor north',
    ]);
  });

  it('needs a sign in', async () => {
    const res = await request(createApp()).get('/api/doctors');

    expect(res.status).toBe(401);
  });
});
