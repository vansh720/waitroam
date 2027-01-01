const MINUTE = 60_000;

/** The local date in a time zone, as in 2027-01-01. */
export function dayIn(timezone: string, now = new Date()) {
  // The Canadian format is the one that writes dates as year-month-day.
  return new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(now);
}

/** The last days up to and including this one, oldest first. */
export function daysUntil(day: string, count: number) {
  const end = Date.parse(`${day}T00:00:00Z`);
  return Array.from({ length: count }, (_, index) =>
    new Date(end - (count - 1 - index) * 24 * 60 * MINUTE).toISOString().slice(0, 10),
  );
}

/** 1 is Monday and 7 is Sunday. */
export const weekdayOf = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay() || 7;

export function minutesBetween(from: Date, to: Date) {
  return (to.getTime() - from.getTime()) / MINUTE;
}

export function addMinutes(date: Date, minutes: number) {
  return new Date(date.getTime() + minutes * MINUTE);
}
