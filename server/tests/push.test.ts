import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { sendNotification, WebPushError } from 'web-push';
import { createApp } from '../src/app.js';
import { PushPhoneModel } from '../src/modules/push/push.model.js';
import { notifyLine, startPush } from '../src/modules/push/push.service.js';
import { useTestDb } from './helpers/db.js';
import { createClinic, signedIn } from './helpers/factory.js';

vi.mock('web-push', async (original) => ({
  ...(await original<typeof import('web-push')>()),
  setVapidDetails: vi.fn(),
  sendNotification: vi.fn(),
}));

useTestDb();

const app = createApp();
const sent = vi.mocked(sendNotification);

beforeAll(startPush);
beforeEach(() => {
  sent.mockReset();
  sent.mockResolvedValue({ statusCode: 201, body: '', headers: {} });
});

const phone = (name: string, language = 'en') => ({
  language,
  subscription: {
    endpoint: `https://fcm.googleapis.com/fcm/send/${name}`,
    expirationTime: null,
    keys: { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) },
  },
});
const signUp = (publicId: string, body: object) =>
  request(app).post(`/api/patient/tokens/${publicId}/phones`).send(body);

/** A clinic of its own, with this many patients in line. */
async function openLine(slug: string, patients: number) {
  const { doctor } = await createClinic(slug);
  const desk = await signedIn(app, `desk@${slug}.example`);
  const line = `/api/queues/${doctor._id.toString()}`;

  const ids: string[] = [];
  for (let n = 0; n < patients; n++) {
    const { body } = await desk.post(`${line}/tokens`).send({ name: `Patient ${n + 1}` });
    ids.push(body.queue.waiting.at(-1).publicId);
  }
  let inside: string | null = null;
  const next = async () => {
    const { body } = await desk.post(`${line}/next`).send({ current: inside }).expect(200);
    inside = body.queue.serving?.id ?? null;
  };
  const act = async (action: string) => {
    await desk.post(`/api/tokens/${inside}/${action}`).expect(200);
    if (action === 'missed') inside = null;
  };
  const takeBreak = (minutes: number) =>
    desk.post(`${line}/break`).send({ current: inside, minutes }).expect(200);
  return { doctorId: doctor._id.toString(), ids, next, act, takeBreak };
}

/** The messages for one phone, in order. Waits until this many have been sent. */
async function messages(name: string, count: number) {
  const mine = () =>
    sent.mock.calls
      .filter(([subscription]) => subscription.endpoint.endsWith(`/${name}`))
      .map(([, payload]) => JSON.parse(String(payload)));
  await vi.waitFor(() => expect(mine().length).toBeGreaterThanOrEqual(count));
  // Gives a message that should not exist the time to show up.
  await new Promise((resolve) => setTimeout(resolve, 100));
  expect(mine()).toHaveLength(count);
  return mine();
}

describe('a patient with notifications on', () => {
  it('hears when to come back, when to go in and when the turn was missed, once each', async () => {
    const { ids, next, act } = await openLine('north', 4);
    const last = ids[3]!;
    await signUp(last, phone('ravi')).expect(204);

    await next(); // A-1 goes in, and two people are left before A-4.
    expect(await messages('ravi', 1)).toEqual([
      {
        kind: 'soon',
        title: '2 people before you',
        body: expect.stringMatching(/^Time to head back\. Expected at \d+:\d\d [ap]m\.$/),
        url: `/t/${last}`,
        tag: last,
      },
    ]);

    await next();
    await next();
    await messages('ravi', 1);

    await next();
    expect((await messages('ravi', 2))[1]).toMatchObject({
      kind: 'turn',
      title: "It's your turn, A-4",
      body: 'Please go to Room 1. Doctor north is ready for you.',
    });

    await act('call-again');
    expect((await messages('ravi', 3))[2].kind).toBe('turn');
    await act('missed');
    expect((await messages('ravi', 4))[3]).toMatchObject({
      kind: 'missed',
      title: 'You missed your turn, A-4',
    });
  });

  it('is written to in Hindi, and signing up again changes the language', async () => {
    const { ids, next } = await openLine('hindi', 2);
    await signUp(ids[0]!, phone('meena')).expect(204);
    await signUp(ids[0]!, phone('meena', 'hi')).expect(204);

    await next();

    const [turn] = await messages('meena', 1);
    expect(turn.title).toBe('आपकी बारी है, A-1');
  });

  it('is not told what the page shows already', async () => {
    const { doctorId, ids, next } = await openLine('known', 2);
    await next();
    await signUp(ids[0]!, phone('inside')).expect(204);
    await signUp(ids[1]!, phone('next-up')).expect(204);

    await notifyLine(doctorId);

    await messages('inside', 0);
    await messages('next-up', 0);
  });

  it('sends once when the line is checked twice at the same moment', async () => {
    const { doctorId, ids, next } = await openLine('twice', 1);
    await next();
    await signUp(ids[0]!, phone('twice')).expect(204);
    await PushPhoneModel.updateOne({ endpoint: /twice/ }, { sent: [] });

    await Promise.all([1, 2, 3, 4].map(() => notifyLine(doctorId)));

    await messages('twice', 1);
  });

  it('can stay away in a long break and is called back near its end', async () => {
    const { doctorId, ids, next, takeBreak } = await openLine('break', 4);
    await signUp(ids[3]!, phone('away')).expect(204);

    await takeBreak(60);
    await next(); // Ends the break.
    await messages('away', 1);

    await takeBreak(60);
    await signUp(ids[2]!, phone('later')).expect(204);
    await notifyLine(doctorId);
    await messages('later', 0);

    // No one touches the queue, only time passes.
    vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + 50 * 60_000 });
    await notifyLine(doctorId);
    vi.useRealTimers();
    expect((await messages('later', 1))[0]).toMatchObject({ kind: 'soon' });
  });
});

describe('signing up', () => {
  it('gives the browser the key', async () => {
    const { body } = await request(app).get('/api/patient/push-key').expect(200);
    expect(body).toEqual({ key: process.env.VAPID_PUBLIC_KEY });
  });

  it('sends only to real push services', async () => {
    const { ids } = await openLine('hosts', 1);
    const at = (endpoint: string) => {
      const body = phone('x');
      return signUp(ids[0]!, { ...body, subscription: { ...body.subscription, endpoint } });
    };

    await at('https://updates.push.services.mozilla.com/wpush/v2/abc').expect(204);
    await at('https://web.push.apple.com/abc').expect(204);
    for (const endpoint of [
      'http://fcm.googleapis.com/fcm/send/abc',
      'https://localhost/abc',
      'https://169.254.169.254/latest/meta-data',
      'https://fcm.googleapis.com.evil.example/abc',
      'https://evil.example/?fcm.googleapis.com',
      'https://fcm.googleapis.com:27017/abc',
      'https://fcm.googleapis.com@evil.example/abc',
      'not a link',
    ]) {
      await at(endpoint).expect(400);
    }
  });

  it('needs a real token and allows five phones for it', async () => {
    await signUp('not-a-real-link', phone('x')).expect(404);

    const { ids } = await openLine('family', 1);
    for (let n = 1; n <= 5; n++) await signUp(ids[0]!, phone(`family-${n}`)).expect(204);
    await signUp(ids[0]!, phone('family-5', 'hi')).expect(204);
    const sixth = await signUp(ids[0]!, phone('family-6')).expect(409);
    expect(sixth.body.error.code).toBe('TOO_MANY_PHONES');
  });
});

it('forgets a phone that is gone, and a failure does not stop the queue', async () => {
  const { ids, next } = await openLine('gone', 2);
  await signUp(ids[0]!, phone('gone')).expect(204);
  await signUp(ids[1]!, phone('broken')).expect(204);
  const endpoints = async () =>
    (await PushPhoneModel.find({ endpoint: /gone|broken/ }).lean()).map(({ endpoint }) =>
      endpoint.split('/').at(-1),
    );
  const fail = (status: number) => new WebPushError('failed', status, {}, '', 'https://x.example');

  sent.mockRejectedValueOnce(fail(410));
  await next();
  await vi.waitFor(async () => expect(await endpoints()).toEqual(['broken']));

  sent.mockRejectedValueOnce(fail(500));
  await next();
  await messages('broken', 1);
  expect(await endpoints()).toEqual(['broken']);
});
