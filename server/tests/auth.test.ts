import express from 'express';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { errorHandler } from '../src/middleware/error-handler.js';
import { requireAuth, requireRole } from '../src/modules/auth/auth.middleware.js';
import { StaffModel } from '../src/modules/staff/staff.model.js';
import { useTestDb } from './helpers/db.js';
import { createClinic, PASSWORD } from './helpers/factory.js';

useTestDb();

const app = createApp();
let clinic: Awaited<ReturnType<typeof createClinic>>;

beforeAll(async () => {
  clinic = await createClinic('north');
});

const signIn = (email: string, password = PASSWORD) =>
  request(app).post('/api/auth/login').send({ email, password });

async function cookieFor(email: string) {
  const res = await signIn(email);
  return res.headers['set-cookie']![0]!.split(';')[0]!;
}

describe('POST /api/auth/login', () => {
  it('signs in and sets a cookie that scripts cannot read', async () => {
    const res = await signIn(' DESK@north.example ');

    expect(res.status).toBe(200);
    expect(res.body.staff).toMatchObject({
      email: 'desk@north.example',
      role: 'reception',
      doctorId: null,
      clinic: { slug: 'north' },
    });
    expect(res.headers['set-cookie']![0]).toMatch(/HttpOnly/);
    expect(res.headers['set-cookie']![0]).toMatch(/SameSite=Lax/);
  });

  it('never returns the password hash', async () => {
    const res = await signIn('desk@north.example');

    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|\$2[aby]\$/);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const wrongPassword = await signIn('desk@north.example', 'nope');
    const unknownEmail = await signIn('nobody@north.example');

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(unknownEmail.body).toEqual(wrongPassword.body);
  });

  it('names the invalid fields', async () => {
    const res = await signIn('not-an-email', '');

    expect(res.status).toBe(400);
    expect(res.body.error.fields).toEqual({
      email: 'Enter a valid email',
      password: 'Enter your password',
    });
  });

  it('rejects objects in place of text', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: { $ne: null }, password: { $ne: null } });

    expect(res.status).toBe(400);
  });

  it('pauses an account after ten wrong passwords, and only that account', async () => {
    for (let i = 0; i < 10; i++) {
      expect((await signIn('target@north.example', 'nope')).status).toBe(401);
    }

    expect((await signIn('target@north.example', 'nope')).status).toBe(429);
    expect((await signIn('desk@north.example')).status).toBe(200);
  });
});

describe('GET /api/auth/me', () => {
  it('returns the signed-in person', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Cookie', await cookieFor('doctor@north.example'));

    expect(res.status).toBe(200);
    expect(res.body.staff.doctorId).toBe(clinic.doctor._id.toString());
  });

  it.each([
    ['no cookie', ''],
    ['a made-up token', 'waitroam_session=abc.def.ghi'],
    [
      'a token signed with another secret',
      `waitroam_session=${jwt.sign({}, 'x'.repeat(40), { subject: '665f1f77bcf86cd799439011' })}`,
    ],
  ])('returns 401 with %s', async (_name, cookie) => {
    const res = await request(app).get('/api/auth/me').set('Cookie', cookie);

    expect(res.status).toBe(401);
  });

  it('returns 401 when the session has expired', async () => {
    const token = jwt.sign({}, process.env.JWT_SECRET!, {
      subject: clinic.reception._id.toString(),
      expiresIn: -1,
    });
    const res = await request(app).get('/api/auth/me').set('Cookie', `waitroam_session=${token}`);

    expect(res.status).toBe(401);
  });

  it('signs out a person who has been removed', async () => {
    const south = await createClinic('south');
    const cookie = await cookieFor('desk@south.example');
    await StaffModel.updateOne({ _id: south.reception._id }, { isActive: false });

    const res = await request(app).get('/api/auth/me').set('Cookie', cookie);

    expect(res.status).toBe(401);
    expect((await signIn('desk@south.example')).status).toBe(401);
  });
});

describe('POST /api/auth/logout', () => {
  it('clears the cookie', async () => {
    const res = await request(app).post('/api/auth/logout');

    expect(res.status).toBe(204);
    expect(res.headers['set-cookie']![0]).toMatch(/waitroam_session=;.*Expires=Thu, 01 Jan 1970/);
  });
});

describe('requireRole', () => {
  const roleApp = express()
    .use(cookieParser())
    .get('/desk', requireAuth, requireRole('reception'), (_req, res) => void res.send('ok'))
    .use(errorHandler);

  it('lets the right role in and keeps others out', async () => {
    const desk = await request(roleApp)
      .get('/desk')
      .set('Cookie', await cookieFor('desk@north.example'));
    const doctor = await request(roleApp)
      .get('/desk')
      .set('Cookie', await cookieFor('doctor@north.example'));

    expect(desk.status).toBe(200);
    expect(doctor.status).toBe(403);
  });
});
