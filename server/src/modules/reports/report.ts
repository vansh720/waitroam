/**
 * Turns counts per day and hour into what the Analytics page shows.
 * Nothing here touches the database, which keeps the rules easy to read and test.
 */
import { weekdayOf } from '../../lib/time.js';

/** How many days each choice on the page covers. */
export const PERIODS = { week: 7, month: 30 } as const;
export type Period = keyof typeof PERIODS;

export const TREND_DAYS = 6 * 7;

/** With fewer patients than this, one slow visit would decide which hour is the longest. */
const MIN_PATIENTS = 3;
/** Hours next to the longest one belong to the same rush when they come this close to it. */
const SAME_RUSH = 0.75;

/** Everyone who took a token in one hour of one day. */
export type HourCount = {
  day: string;
  hour: number;
  seen: number;
  called: number;
  /** All their waits together, in minutes. */
  waited: number;
};

/** `days` are the last six weeks, oldest first. The period is the end of it. */
export function buildReport(counts: HourCount[], days: string[], period: Period) {
  const shown = days.slice(-PERIODS[period]);
  const inPeriod = counts.filter(({ day }) => day >= shown[0]!);
  const hours = byWeekdayAndHour(inPeriod);

  return {
    from: shown[0]!,
    to: shown.at(-1)!,
    seen: sum(inPeriod, 'seen'),
    days: shown.map((day) => ({
      day,
      seen: sum(
        inPeriod.filter((count) => count.day === day),
        'seen',
      ),
    })),
    weeks: weeksOf(days).map(([from, ...rest]) => ({
      from: from!,
      averageWait: averageWait(
        counts.filter(({ day }) => day >= from! && day <= (rest.at(-1) ?? from!)),
      ),
    })),
    hours,
    longest: findLongest(hours),
  };
}

const sum = (counts: HourCount[], key: 'seen' | 'called' | 'waited') =>
  counts.reduce((total, count) => total + count[key], 0);

function averageWait(counts: HourCount[]) {
  const called = sum(counts, 'called');
  return called === 0 ? null : Math.round(sum(counts, 'waited') / called);
}

function weeksOf(days: string[]) {
  return Array.from({ length: days.length / 7 }, (_, week) => days.slice(week * 7, week * 7 + 7));
}

type HourWait = { weekday: number; hour: number; called: number; averageWait: number };

/** The average wait for each weekday and hour in which somebody was called. */
function byWeekdayAndHour(counts: HourCount[]): HourWait[] {
  const groups = Map.groupBy(counts, ({ day, hour }) => weekdayOf(day) * 100 + hour);

  return [...groups.entries()]
    .sort(([a], [b]) => a - b)
    .flatMap(([key, group]) => {
      const wait = averageWait(group);
      if (wait === null) return [];
      return {
        weekday: Math.floor(key / 100),
        hour: key % 100,
        called: sum(group, 'called'),
        averageWait: wait,
      };
    });
}

/** The hour with the longest wait, and the whole rush around it. */
function findLongest(hours: HourWait[]) {
  const [longest] = hours
    .filter(({ called }) => called >= MIN_PATIENTS)
    .sort((a, b) => b.averageWait - a.averageWait);
  if (!longest) return null;

  const isRush = (hour: number) =>
    hours.some(
      (other) =>
        other.weekday === longest.weekday &&
        other.hour === hour &&
        other.averageWait >= longest.averageWait * SAME_RUSH,
    );
  let from = longest.hour;
  let to = longest.hour + 1;
  while (isRush(from - 1)) from -= 1;
  while (isRush(to)) to += 1;

  const { weekday, hour, averageWait } = longest;
  return { weekday, hour, averageWait, from, to };
}
