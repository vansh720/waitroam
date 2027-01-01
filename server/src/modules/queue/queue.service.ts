/**
 * Every change to a line. Each change names the status it expects, so when two people act at the
 * same moment one of them wins and the other is told that the queue has changed. Every change is
 * also announced, for the open screens and the phones.
 */
import type { mongo, Types } from 'mongoose';
import { AppError } from '../../lib/app-error.js';
import { isDuplicate } from '../../lib/duplicate.js';
import { addMinutes, dayIn } from '../../lib/time.js';
import type { Clinic } from '../clinics/clinic.model.js';
import type { Doctor } from '../doctors/doctor.model.js';
import { endBreak, findBreak, startBreak, takeNumber } from './queue-day.model.js';
import { announceChange } from './queue-events.js';
import { buildQueue, returningPlace } from './queue.js';
import { LINE_ORDER, TokenModel, type Token, type TokenSource } from './token.model.js';

/** One doctor's line on one day. */
export type Line = {
  doctor: Doctor & { _id: Types.ObjectId };
  day: string;
};

const MAX_TOKENS_PER_PHONE = 3;

const queueChanged = () =>
  new AppError(409, 'QUEUE_CHANGED', 'The queue has just changed. Please check it and try again.');

export function lineToday(doctor: Line['doctor'], clinic: Pick<Clinic, 'timezone'>): Line {
  return { doctor, day: dayIn(clinic.timezone) };
}

export async function loadQueue({ doctor, day }: Line, now = new Date()) {
  const [tokens, breakUntil] = await Promise.all([
    TokenModel.find({ doctor: doctor._id, day }).lean<Token[]>(),
    findBreak(doctor._id, day),
  ]);
  return buildQueue(tokens, doctor.minutesPerPatient, now, breakUntil);
}

type NewToken = { name: string; phone?: string; priority?: boolean; source: TokenSource };

export async function addToken({ doctor, day }: Line, input: NewToken) {
  const number = await takeNumber(doctor._id, day);

  const token = await TokenModel.create({
    clinic: doctor.clinic,
    doctor: doctor._id,
    day,
    number,
    order: number,
    patientName: input.name,
    phone: input.phone,
    priority: input.priority ?? false,
    source: input.source,
  });
  announceChange(doctor.clinic, doctor._id);
  return token;
}

/** Someone is in line or inside. */
export async function hasPatients({ doctor, day }: Line) {
  const status = { $in: ['waiting', 'serving'] as const };
  return Boolean(await TokenModel.exists({ doctor: doctor._id, day, status }));
}

/** Stops one phone from filling the line. A parent can still bring two children. */
export async function checkPhoneLimit({ doctor, day }: Line, phone: string) {
  const active = await TokenModel.countDocuments({
    clinic: doctor.clinic,
    day,
    phone,
    status: { $in: ['waiting', 'serving'] },
  });
  if (active >= MAX_TOKENS_PER_PHONE) {
    throw new AppError(
      409,
      'TOO_MANY_TOKENS',
      'This number already has three tokens today. Please ask at the desk.',
    );
  }
}

/**
 * Ends the current visit and calls the next patient. These are two steps, not a transaction:
 * if the server stops in between, nobody is inside and pressing "Next" again continues the line.
 * It also ends a break, because the doctor is back.
 */
export async function callNext({ doctor, day }: Line, current: Types.ObjectId | null) {
  const line = { doctor: doctor._id, day };
  const now = new Date();

  if (current) await finishVisit(line, current);

  try {
    await TokenModel.findOneAndUpdate(
      { ...line, status: 'waiting' },
      { status: 'serving', calledAt: now, lastCalledAt: now, callCount: 1 },
      { sort: LINE_ORDER },
    );
  } catch (error) {
    // The index that allows one patient inside refused a second one.
    if (isDuplicate(error)) throw queueChanged();
    throw error;
  }
  await endBreak(doctor._id, day);
  announceChange(doctor.clinic, doctor._id);
}

/** Ends the current visit and keeps the room empty for a while. */
export async function takeBreak(
  { doctor, day }: Line,
  { current, minutes }: { current: Types.ObjectId | null; minutes: number },
) {
  const line = { doctor: doctor._id, day };

  if (current) await finishVisit(line, current);
  // The screen showed an empty room, but somebody has just been called in.
  else if (await TokenModel.exists({ ...line, status: 'serving' })) throw queueChanged();

  await startBreak(doctor._id, day, addMinutes(new Date(), minutes));
  announceChange(doctor.clinic, doctor._id);
}

async function finishVisit(line: { doctor: Types.ObjectId; day: string }, current: Types.ObjectId) {
  const finished = await TokenModel.updateOne(
    { ...line, _id: current, status: 'serving' },
    { status: 'done', finishedAt: new Date() },
  );
  if (finished.modifiedCount === 0) throw queueChanged();
}

export async function callAgain(token: Token) {
  await change(token, 'serving', { $set: { lastCalledAt: new Date() }, $inc: { callCount: 1 } });
}

export async function markMissed(token: Token) {
  await change(token, 'serving', { $set: { status: 'missed', finishedAt: new Date() } });
}

export async function cancel(token: Token) {
  await change(token, 'waiting', { $set: { status: 'cancelled', finishedAt: new Date() } });
}

export async function setPriority(token: Token, priority: boolean) {
  await change(token, 'waiting', { $set: { priority } });
}

/** Puts a patient who missed their turn back in line, near the front. */
export async function putBack(token: Token) {
  await change(token, 'missed', await returnToLine(token));
}

/** The patient was called but needs more time, so the next two people go first. Works once. */
export async function letOthersGo(token: Token) {
  if (token.delayed) {
    throw new AppError(409, 'ALREADY_DELAYED', 'You can only ask for more time once.');
  }
  const update = await returnToLine(token);
  await change(token, 'serving', { ...update, $set: { ...update.$set, delayed: true } });
}

async function returnToLine(token: Token) {
  const tokens = await TokenModel.find({ doctor: token.doctor, day: token.day }).lean<Token[]>();
  const { waiting } = buildQueue(tokens, 1, new Date());
  const lastNumber = Math.max(...tokens.map(({ number }) => number));
  const { order } = returningPlace(waiting, lastNumber);

  return {
    $set: { status: 'waiting' as const, order, priority: false, callCount: 0 },
    $unset: { calledAt: 1, lastCalledAt: 1, finishedAt: 1 } as const,
  };
}

async function change(token: Token, from: Token['status'], update: mongo.UpdateFilter<Token>) {
  const result = await TokenModel.updateOne({ _id: token._id, status: from }, update);
  if (result.modifiedCount === 0) throw queueChanged();
  announceChange(token.clinic, token.doctor);
}
