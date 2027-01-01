/** Tells patients on their phone when to come back and when to go in, even with the page closed. */
import type { Types } from 'mongoose';
import { sendNotification, setVapidDetails, WebPushError } from 'web-push';
import { env } from '../../config/env.js';
import { AppError } from '../../lib/app-error.js';
import { logger } from '../../lib/logger.js';
import { ClinicModel } from '../clinics/clinic.model.js';
import { DoctorModel } from '../doctors/doctor.model.js';
import { doctorsOnBreak } from '../queue/queue-day.model.js';
import { queueEvents } from '../queue/queue-events.js';
import { lineToday, loadQueue, type Line } from '../queue/queue.service.js';
import type { Queue } from '../queue/queue.js';
import { codeOf } from '../queue/queue.views.js';
import type { Token } from '../queue/token.model.js';
import { PushPhoneModel, type PushPhone } from './push.model.js';
import { newsText, type News } from './push.text.js';

/** A family can follow one token together. */
const MAX_PHONES = 5;
/** How long a push service keeps trying to reach a phone that is off. Later the news is old. */
const KEEP_TRYING = { turn: 10 * 60, soon: 30 * 60, missed: 60 * 60 };
const MINUTE = 60_000;

/** The browser needs this to sign up. Null when notifications are turned off. */
export const pushKey = env.VAPID_PUBLIC_KEY || null;

type NewPhone = {
  language: PushPhone['language'];
  subscription: { endpoint: string; keys: { p256dh: string; auth: string } };
};

/** Signs a phone up for one token. Doing it again only changes the language. */
export async function addPhone(
  line: Line,
  token: Token,
  { language, subscription: { endpoint, keys } }: NewPhone,
) {
  const others = await PushPhoneModel.countDocuments({
    token: token._id,
    endpoint: { $ne: endpoint },
  });
  if (others >= MAX_PHONES) {
    throw new AppError(409, 'TOO_MANY_PHONES', 'Five phones already follow this token.');
  }

  // The patient is looking at the page right now, so what it shows is not news to them.
  const known = newsFor(line, await loadQueue(line), token._id);
  await PushPhoneModel.updateOne(
    { token: token._id, endpoint },
    {
      $set: { keys, language },
      $setOnInsert: { doctor: token.doctor, sent: known ? ['soon', known.key] : [] },
    },
    { upsert: true },
  );
}

/** Sends the phones of one line whatever they do not know yet. */
export async function notifyLine(doctorId: string) {
  const phones = await PushPhoneModel.find({ doctor: doctorId }).lean<PushPhone[]>();
  const doctor = phones.length > 0 && (await DoctorModel.findById(doctorId).lean());
  const clinic = doctor && (await ClinicModel.findById(doctor.clinic).lean());
  if (!clinic) return;

  const line = lineToday(doctor, clinic);
  const queue = await loadQueue(line);

  await Promise.all(
    phones.map(async (phone) => {
      const found = newsFor(line, queue, phone.token);
      // Only one of two calls at the same moment gets to add the key, so only one of them sends.
      if (found && (await markAsSent(phone, found.key))) {
        await send(phone, found, newsText(found.news, phone.language, clinic.timezone));
      }
    }),
  );
}

type Found = { key: string; news: News; publicId: string };

/** What this patient should know now. A new call or a new miss has a new key, so it is news again. */
function newsFor(line: Line, queue: Queue, tokenId: Types.ObjectId): Found | null {
  const isToken = (token: Token) => token._id.equals(tokenId);
  const found = (token: Token, key: string, news: News): Found => ({
    key,
    news,
    publicId: token.publicId,
  });

  if (queue.serving && isToken(queue.serving)) {
    const { name, room } = line.doctor;
    const code = codeOf(line, queue.serving);
    const key = `turn ${queue.serving.lastCalledAt?.getTime()}`;
    return found(queue.serving, key, { kind: 'turn', code, doctor: name, room });
  }

  const missed = queue.missed.find(isToken);
  if (missed) {
    const key = `missed ${missed.finishedAt?.getTime()}`;
    return found(missed, key, { kind: 'missed', code: codeOf(line, missed) });
  }

  const index = queue.waiting.findIndex(isToken);
  if (index === -1) return null;
  const { ahead, expectedAt, isAlmost } = queue.waitFor(index);
  const token = queue.waiting[index]!;
  return isAlmost
    ? found(token, 'soon', { kind: 'soon', code: codeOf(line, token), ahead, expectedAt })
    : null;
}

async function markAsSent(phone: PushPhone, key: string) {
  const { modifiedCount } = await PushPhoneModel.updateOne(
    { _id: phone._id, sent: { $ne: key } },
    { $push: { sent: key } },
  );
  return modifiedCount === 1;
}

async function send(
  { _id, endpoint, keys }: PushPhone,
  { news, publicId }: Found,
  text: { title: string; body: string },
) {
  const message = { ...text, kind: news.kind, url: `/t/${publicId}`, tag: publicId };
  try {
    await sendNotification({ endpoint, keys }, JSON.stringify(message), {
      TTL: KEEP_TRYING[news.kind],
      urgency: 'high',
      // For a phone that was off, newer news about the same token replaces the older.
      topic: publicId,
      timeout: 10_000,
    });
  } catch (error) {
    const status = error instanceof WebPushError ? error.statusCode : null;
    // The patient turned notifications off, or removed the app.
    if (status === 404 || status === 410) await PushPhoneModel.deleteOne({ _id });
    // The address of a phone is private, so it stays out of the log.
    else logger.warn({ status, kind: news.kind }, 'Could not send a notification');
  }
}

/** Does nothing without the keys. */
export function startPush() {
  if (!pushKey) return;
  setVapidDetails(env.VAPID_SUBJECT, pushKey, env.VAPID_PRIVATE_KEY);

  const notify = (doctorId: string) =>
    notifyLine(doctorId).catch((error: unknown) => logger.error(error, 'Could not notify a line'));

  queueEvents.on('changed', ({ doctorId }) => void notify(doctorId));

  // Near the end of a long break it is time to come back, without any change to the line.
  setInterval(() => {
    doctorsOnBreak()
      .then((doctors) => Promise.all(doctors.map(notify)))
      .catch((error: unknown) => logger.error(error, 'Could not check the breaks'));
  }, MINUTE).unref();
}
