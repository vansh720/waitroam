/** Six weeks of made-up visits, so the demo clinic has something to show on the Analytics page. */
import type { Types } from 'mongoose';
import { addMinutes, dayIn, daysUntil, weekdayOf } from '../lib/time.js';
import type { Clinic } from '../modules/clinics/clinic.model.js';
import type { Doctor } from '../modules/doctors/doctor.model.js';
import { TokenModel, type TokenSource } from '../modules/queue/token.model.js';

const DAYS = 42;
/** How full each hour is. Above 1, more patients come than the doctor can see. */
const MORNING = { 9: 0.75, 10: 1.25, 11: 1.15, 12: 0.8, 13: 0.3 };
const EVENING = { 17: 0.8, 18: 1.1, 19: 0.5 };
/** Monday to Saturday. The clinic is closed on Sunday. */
const WEEKDAYS = [1.2, 0.95, 0.85, 0.9, 1, 1.1];

type WithId<T> = T & { _id: Types.ObjectId };

/** Fills only the days on which a doctor has no tokens, so running it again adds nothing twice. */
export async function addDemoHistory(clinic: WithId<Clinic>, doctors: WithId<Doctor>[]) {
  const days = daysUntil(dayIn(clinic.timezone), DAYS + 1).slice(0, -1);

  for (const doctor of doctors) {
    const known = await TokenModel.distinct('day', { doctor: doctor._id });
    const tokens = days
      .filter((day) => !known.includes(day))
      .flatMap((day) => dayOfVisits(clinic, doctor, day, days.indexOf(day) / DAYS));
    await TokenModel.insertMany(tokens);
  }
}

/** `progress` goes from 0 to 1 over the six weeks, in which the clinic slowly gets better. */
function dayOfVisits(
  clinic: WithId<Clinic>,
  doctor: WithId<Doctor>,
  day: string,
  progress: number,
) {
  const weekday = weekdayOf(day);
  if (weekday === 7) return [];

  const random = randomFrom(`${day}${doctor.prefix}`);
  const usual = doctor.minutesPerPatient;
  const opensAt = (hour: number) => new Date(`${day}T${String(hour).padStart(2, '0')}:00:00+05:30`);

  const arrivals = Object.entries(weekday === 6 ? MORNING : { ...MORNING, ...EVENING })
    .flatMap(([hour, fullness]) => {
      const load = fullness * WEEKDAYS[weekday - 1]! * (1.08 - 0.16 * progress);
      const patients = Math.round((load * 60) / usual);
      return Array.from({ length: patients }, () =>
        addMinutes(opensAt(Number(hour)), random() * 60),
      );
    })
    .sort((a, b) => a.getTime() - b.getTime());

  let free = opensAt(9);
  return arrivals.map((createdAt, index) => {
    const token = {
      clinic: clinic._id,
      doctor: doctor._id,
      day,
      number: index + 1,
      order: index + 1,
      source: sourceFrom(random()),
      createdAt,
    };
    const fate = random();
    if (fate < 0.03) {
      return { ...token, status: 'cancelled', finishedAt: addMinutes(createdAt, 10) };
    }

    const calledAt = new Date(Math.max(free.getTime(), createdAt.getTime() + 60_000));
    const isMissed = fate < 0.07;
    const finishedAt = addMinutes(calledAt, isMissed ? 2 : usual * (0.55 + 0.8 * random()));
    free = finishedAt;
    return {
      ...token,
      status: isMissed ? 'missed' : 'done',
      calledAt,
      lastCalledAt: calledAt,
      callCount: isMissed ? 2 : 1,
      finishedAt,
    };
  });
}

const sourceFrom = (value: number): TokenSource =>
  value < 0.55 ? 'qr' : value < 0.85 ? 'walk_in' : 'appointment';

/** The same text always gives the same numbers, so every demo looks alike. */
function randomFrom(text: string) {
  let state = [...text].reduce(
    (hash, letter) => Math.imul(hash ^ letter.charCodeAt(0), 16777619),
    2166136261,
  );
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}
