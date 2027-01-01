/**
 * The rules of the line: who is next, how long it takes, and where a patient returns to.
 * Nothing here touches the database, which keeps the rules easy to read and test.
 */
import { addMinutes, minutesBetween } from '../../lib/time.js';
import type { Token } from './token.model.js';

/** Visits are measured once there are this many, so one odd visit does not change every wait. */
const MIN_VISITS = 3;
const RECENT_VISITS = 10;
/** A longer visit usually means that somebody forgot to press "Done". */
export const LONGEST_VISIT = 60;
/** How many people stay ahead of a patient who missed their turn and came back. */
const AHEAD_OF_RETURNING = 2;
/** With this many people ahead, a patient should be walking back. */
const ALMOST = 2;
/** Time to get back to the clinic, in minutes. */
const WAY_BACK = 15;

export type Queue = ReturnType<typeof buildQueue>;

/** Turns one doctor's tokens for one day into the line as it is right now. */
export function buildQueue(
  tokens: Token[],
  minutesPerPatient: number,
  now: Date,
  plannedBreak: Date | null = null,
) {
  const serving = tokens.find((token) => token.status === 'serving') ?? null;
  const waiting = tokens.filter((token) => token.status === 'waiting').sort(byPlace);
  const missed = tokens.filter((token) => token.status === 'missed');
  const done = tokens.filter((token) => token.status === 'done');

  const pace = measurePace(done, minutesPerPatient);
  const minutesInside = serving?.calledAt ? minutesBetween(serving.calledAt, now) : 0;
  // A break counts only while the room is empty and its time is not over.
  const breakUntil = !serving && plannedBreak && plannedBreak > now ? plannedBreak : null;

  let untilFree = 0;
  if (serving) untilFree = Math.max(1, pace - minutesInside);
  else if (breakUntil) untilFree = minutesBetween(now, breakUntil);

  /** The wait for someone with this many people ahead of them, not counting the one inside. */
  const waitFor = (ahead: number) => {
    const waitMinutes = Math.round(untilFree + ahead * pace);
    const expectedAt = addMinutes(now, waitMinutes);
    const canLeave = waitMinutes > WAY_BACK + 5;
    return {
      ahead,
      waitMinutes,
      expectedAt,
      /** Time to come back. In a long break even the next patient can stay away a while longer. */
      isAlmost: ahead <= ALMOST && !(breakUntil && canLeave),
      /** How long the patient can stay away, or null when it is not worth leaving. */
      freeUntil: canLeave ? addMinutes(expectedAt, -WAY_BACK) : null,
    };
  };

  return {
    serving,
    minutesInside,
    breakUntil,
    waiting,
    missed,
    seen: done.length,
    pace,
    ...measureWaits(tokens),
    waitFor,
  };
}

function byPlace(a: Token, b: Token) {
  return Number(b.priority) - Number(a.priority) || a.order - b.order || a.number - b.number;
}

/** Minutes per visit, from today's most recent visits. Falls back to the doctor's usual time. */
function measurePace(done: Token[], usual: number) {
  const visits = done
    .filter((token) => token.calledAt && token.finishedAt)
    .sort((a, b) => b.finishedAt!.getTime() - a.finishedAt!.getTime())
    .map((token) => minutesBetween(token.calledAt!, token.finishedAt!))
    .filter((minutes) => minutes <= LONGEST_VISIT)
    .slice(0, RECENT_VISITS);

  return visits.length < MIN_VISITS ? usual : Math.max(1, median(visits));
}

/** Unlike an average, the median ignores a single very short or very long visit. */
function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

/** How many patients were called today, and how long they waited for it in minutes. */
function measureWaits(tokens: Token[]) {
  const waits = tokens
    .filter((token) => token.calledAt)
    .map((token) => minutesBetween(token.createdAt, token.calledAt!));

  const total = waits.reduce((sum, minutes) => sum + minutes, 0);
  return { called: waits.length, averageWait: waits.length ? total / waits.length : null };
}

/**
 * The place for a patient who missed their turn and came back: behind the next two people, and
 * always behind priority patients. `order` lands halfway between its two neighbours, so nobody
 * else has to move.
 */
export function returningPlace(waiting: Token[], lastNumber: number) {
  const regular = waiting.filter((token) => !token.priority);
  const priorityCount = waiting.length - regular.length;
  const ahead = Math.max(priorityCount, Math.min(AHEAD_OF_RETURNING, waiting.length));

  const before = regular[ahead - priorityCount - 1]?.order ?? 0;
  // At the end of the line, the next new token will get lastNumber + 1.
  const after = regular[ahead - priorityCount]?.order ?? lastNumber + 1;

  return { ahead, order: (before + after) / 2 };
}
