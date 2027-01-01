/** What staff and patients are allowed to see. Patients never see another patient's name. */
import type { Types } from 'mongoose';
import type { Clinic } from '../clinics/clinic.model.js';
import { loadQueue, type Line } from './queue.service.js';
import { returningPlace, type Queue } from './queue.js';
import type { Token } from './token.model.js';

export const codeOf = ({ doctor }: Line, token: Token) => `${doctor.prefix}-${token.number}`;

export const clinicView = (clinic: Clinic & { _id: Types.ObjectId }) => ({
  id: clinic._id.toString(),
  name: clinic.name,
  slug: clinic.slug,
  timezone: clinic.timezone,
  address: clinic.address ?? null,
});

const doctorView = ({ doctor }: Line) => ({
  id: doctor._id.toString(),
  name: doctor.name,
  speciality: doctor.speciality,
  room: doctor.room,
});

export async function staffQueueView(line: Line) {
  const queue = await loadQueue(line);

  const tokenView = (token: Token) => ({
    id: token._id.toString(),
    publicId: token.publicId,
    code: codeOf(line, token),
    status: token.status,
    source: token.source,
    priority: token.priority,
    patientName: token.patientName ?? null,
    phone: token.phone ?? null,
    calledAt: token.calledAt ?? null,
    callCount: token.callCount,
    finishedAt: token.finishedAt ?? null,
  });

  return {
    doctor: doctorView(line),
    /** Measured from today's visits, so it can differ from the doctor's usual time. */
    minutesPerPatient: Math.round(queue.pace),
    serving: queue.serving && {
      ...tokenView(queue.serving),
      secondsInside: Math.floor(queue.minutesInside * 60),
    },
    /** When the doctor is back, or null when they are not on a break. */
    breakUntil: queue.breakUntil,
    waiting: queue.waiting.map((token, index) => ({
      ...tokenView(token),
      ...queue.waitFor(index),
    })),
    missed: queue.missed.map(tokenView),
    /** What a new patient would get right now. */
    newToken: queue.waitFor(queue.waiting.length),
    seen: queue.seen,
    called: queue.called,
    averageWait: queue.averageWait && Math.round(queue.averageWait),
  };
}

/** One doctor in the list a patient picks from. */
export async function joinOptionView(line: Line) {
  const queue = await loadQueue(line);
  return { ...doctorView(line), ...queue.waitFor(queue.waiting.length) };
}

const NEXT_ON_BOARD = 4;

/** One room on the waiting room TV. Everyone can see it, so it has codes and no names. */
export async function boardRoomView(line: Line) {
  const { serving, breakUntil, waiting, waitFor } = await loadQueue(line);
  return {
    doctor: doctorView(line),
    /** `calledAt` changes when the patient is called again, so the TV can draw attention to it. */
    serving: serving && { code: codeOf(line, serving), calledAt: serving.lastCalledAt },
    breakUntil,
    next: waiting.slice(0, NEXT_ON_BOARD).map((token) => codeOf(line, token)),
    /** The next patient should be at the clinic by now. */
    isNextSoon: waitFor(0).isAlmost,
  };
}

export async function patientTokenView(
  line: Line,
  token: Token,
  clinic: Clinic & { _id: Types.ObjectId },
  today: string,
) {
  const base = {
    publicId: token.publicId,
    code: codeOf(line, token),
    clinic: clinicView(clinic),
    doctor: doctorView(line),
  };

  const isOpen = ['waiting', 'serving', 'missed'].includes(token.status);
  if (isOpen && token.day !== today) return { ...base, status: 'expired' as const };

  const queue = await loadQueue(line);
  return {
    ...base,
    status: token.status,
    callCount: token.callCount,
    canDelay: token.status === 'serving' && !token.delayed,
    nowServing: queue.serving && codeOf(line, queue.serving),
    breakUntil: queue.breakUntil,
    place: placeOf(queue, token),
    /** The codes ahead, in order. */
    ahead: codesAhead(line, queue, token),
  };
}

/** Where a waiting patient stands, or where a patient who missed their turn would return to. */
function placeOf(queue: Queue, token: Token) {
  if (token.status === 'missed') {
    return queue.waitFor(returningPlace(queue.waiting, token.number).ahead);
  }
  const index = indexInLine(queue, token);
  return index === -1 ? null : queue.waitFor(index);
}

function codesAhead(line: Line, queue: Queue, token: Token) {
  const index = indexInLine(queue, token);
  return index === -1 ? [] : queue.waiting.slice(0, index).map((other) => codeOf(line, other));
}

function indexInLine(queue: Queue, token: Token) {
  return queue.waiting.findIndex((other) => other._id.equals(token._id));
}
