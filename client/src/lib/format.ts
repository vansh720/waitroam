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
