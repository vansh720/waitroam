const MINUTE = 60_000;

/** The local date in a time zone, as in 2027-01-01. */
export function dayIn(timezone: string, now = new Date()) {
  // The Canadian format is the one that writes dates as year-month-day.
  return new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(now);
}

export function minutesBetween(from: Date, to: Date) {
  return (to.getTime() - from.getTime()) / MINUTE;
}

export function addMinutes(date: Date, minutes: number) {
  return new Date(date.getTime() + minutes * MINUTE);
}
