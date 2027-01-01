import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { Server } from 'socket.io';
import { io as connect, type Socket } from 'socket.io-client';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { startLive } from '../src/modules/live/live.js';
import { useTestDb } from './helpers/db.js';
import { createClinic, signedIn } from './helpers/factory.js';

useTestDb();

const app = createApp();
const server = createServer(app);
const live = startLive(server);

type Change = { doctorId: string };
type Screen = { socket: Socket; changes: Change[] };

let desk: Awaited<ReturnType<typeof signedIn>>;
let doctorId: string;
let north: Screen;
let south: Screen;

/** Opens a screen that follows one clinic and remembers what it was told. */
async function openScreen(clinicId: string): Promise<Screen> {
  const { port } = server.address() as AddressInfo;
  const socket = connect(`http://localhost:${port}`, {
    path: '/api/live',
    query: { clinic: clinicId },
    transports: ['websocket'],
    forceNew: true,
  });
  const changes: Change[] = [];
  socket.on('queue-changed', (change: Change) => changes.push(change));
  await new Promise<void>((resolve, reject) => {
    socket.once('connect', resolve);
    socket.once('connect_error', reject);
  });
  return { socket, changes };
}

/** Messages arrive in order, so once this one is here every earlier one is too. */
async function settle(screen: Screen) {
  const arrived = new Promise<void>((resolve) => screen.socket.once('test-end', () => resolve()));
  (live as unknown as Server).emit('test-end');
  await arrived;
}

beforeAll(async () => {
  const clinic = await createClinic('north');
  const other = await createClinic('south');
  doctorId = clinic.doctor._id.toString();
  desk = await signedIn(app, 'desk@north.example');

  await new Promise<void>((resolve) => server.listen(0, resolve));
  north = await openScreen(clinic.clinic._id.toString());
  south = await openScreen(other.clinic._id.toString());
});

beforeEach(() => {
  north.changes.length = 0;
  south.changes.length = 0;
});

afterAll(async () => {
  north.socket.disconnect();
  south.socket.disconnect();
  if (server.listening) await live.close();
});

it('tells only the screens of that clinic, without any patient details', async () => {
  await request(app)
    .post('/api/patient/clinics/north/tokens')
    .send({ doctorId, name: 'Ravi Kumar', phone: '9876500001' })
    .expect(201);

  await Promise.all([settle(north), settle(south)]);
  expect(north.changes).toEqual([{ doctorId }]);
  expect(south.changes).toEqual([]);
});

it('announces every kind of change once, and nothing when a change is refused', async () => {
  const announced = async (action: Promise<{ status: number; body: { queue: Line } }>) => {
    north.changes.length = 0;
    const { status, body } = await action;
    await settle(north);
    return { status, count: north.changes.length, queue: body.queue };
  };
  type Line = { serving: { id: string; publicId: string }; waiting: { id: string }[] };
  const post = (path: string, body: object = {}) => announced(desk.post(path).send(body).then());
  const once = (status: number) => ({ status, count: 1 });

  const line = `/api/queues/${doctorId}`;
  const added = await post(`${line}/tokens`, { name: 'Meena Das' });
  expect(added).toMatchObject(once(201));
  const meena = `/api/tokens/${added.queue.waiting.at(-1)!.id}`;

  expect(await post(`${meena}/priority`, { priority: true })).toMatchObject(once(200));
  const called = await post(`${line}/next`, { current: null });
  expect(called).toMatchObject(once(200));
  expect(await post(`${line}/next`, { current: null })).toMatchObject({ status: 409, count: 0 });
  expect(await post(`${meena}/call-again`)).toMatchObject(once(200));

  const delay = request(app).post(`/api/patient/tokens/${called.queue.serving.publicId}/delay`);
  expect(await announced(delay.then())).toMatchObject(once(200));

  const second = await post(`${line}/next`, { current: null });
  expect(await post(`/api/tokens/${second.queue.serving.id}/missed`)).toMatchObject(once(200));
  expect(await post(`/api/tokens/${second.queue.serving.id}/put-back`)).toMatchObject(once(200));
  expect(await post(`${meena}/cancel`)).toMatchObject(once(200));
  expect(await post(`${meena}/cancel`)).toMatchObject({ status: 409, count: 0 });
  expect(await post(`${line}/break`, { current: null, minutes: 15 })).toMatchObject(once(200));
});

it('lets the server stop while screens are open, and they try to come back', async () => {
  const reason = new Promise((resolve) => north.socket.once('disconnect', resolve));

  await live.close();

  expect(server.listening).toBe(false);
  // After "io server disconnect" a screen would stay away for good.
  expect(await reason).toBe('transport close');
  expect(north.socket.active).toBe(true);
});
