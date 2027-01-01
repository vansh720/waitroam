import mongoose from 'mongoose';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { isDbConnected } from '../src/config/db.js';

vi.mock('../src/config/db.js', () => ({ isDbConnected: vi.fn() }));

const app = createApp();

beforeEach(() => {
  vi.mocked(isDbConnected).mockReturnValue(true);
});

describe('GET /api/health', () => {
  it('is ok when the database is connected', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', database: 'connected' });
  });

  it('returns 503 when the database is down', async () => {
    vi.mocked(isDbConnected).mockReturnValue(false);

    const res = await request(app).get('/api/health');

    expect(res.status).toBe(503);
    expect(res.body.database).toBe('disconnected');
  });
});

describe('errors', () => {
  it('returns JSON for an unknown route', async () => {
    const res = await request(app).get('/api/nope');

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('returns 400 for a broken JSON body', async () => {
    const res = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{"name":');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('BAD_REQUEST');
  });

  it('hides the details of an unexpected error', async () => {
    vi.mocked(isDbConnected).mockImplementation(() => {
      throw new Error('secret detail');
    });

    const res = await request(app).get('/api/health');

    expect(res.status).toBe(500);
    expect(JSON.stringify(res.body)).not.toContain('secret detail');
  });
});

// The other test files load every model through their helpers, which would hide a missing import.
it('loads the models it needs without help from the tests', () => {
  expect(mongoose.modelNames()).toEqual(expect.arrayContaining(['Clinic', 'Doctor', 'Staff']));
});

it('lets nothing on the way keep a copy of an answer', async () => {
  const res = await request(app).get('/api/health');

  expect(res.headers['cache-control']).toBe('private, no-cache');
});
