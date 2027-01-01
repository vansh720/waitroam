/** A time of day at the clinic, such as 11:20 am. */
export function formatTime(date: string | number, timezone: string, locale = 'en-IN') {
  return new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: timezone,
  }).format(new Date(date));
}

/** A day at the clinic, such as Friday, 1 January. */
export function formatDay(date: string | number, timezone: string) {
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: timezone,
  }).format(new Date(date));
}

/** 9876543210 becomes 98765 43210. */
export const formatPhone = (phone: string) => phone.replace(/^(\d{5})(\d{5})$/, '$1 $2');

export const timesText = (count: number) =>
  count <= 1 ? 'once' : count === 2 ? 'twice' : `${count} times`;

/** A date without a time, such as 2027-01-01, is the same day in every time zone. */
const dayText = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-IN', { ...options, timeZone: 'UTC' }).format(new Date(day));

/** 16 Nov */
export const shortDate = (day: string) => dayText(day, { day: 'numeric', month: 'short' });

/** Mon */
export const shortWeekday = (day: string) => dayText(day, { weekday: 'short' });

/** 21 to 26 December, or 26 December to 1 January. */
export function dateRange(from: string, to: string) {
  const sameMonth = from.slice(0, 7) === to.slice(0, 7);
  const start = dayText(from, sameMonth ? { day: 'numeric' } : { day: 'numeric', month: 'long' });
  return `${start} to ${dayText(to, { day: 'numeric', month: 'long' })}`;
}

/** 11 am */
export const hourText = (hour: number) => `${hour % 12 || 12}\u00a0${hour % 24 < 12 ? 'am' : 'pm'}`;

/** Two letters for a person: Dr. Neha Rao becomes NR. */
export const initials = (name: string) =>
  name
    .replace(/^dr\.?\s+/i, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => [...word][0] ?? '')
    .join('')
    .toUpperCase();
