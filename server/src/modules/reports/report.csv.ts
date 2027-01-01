import { minutesBetween } from '../../lib/time.js';
import type { loadVisits } from './report.service.js';

const COLUMNS = [
  'Date',
  'Token',
  'Doctor',
  'Joined by',
  'Priority',
  'Joined at',
  'Called at',
  'Finished at',
  'Wait (min)',
  'Visit (min)',
  'Result',
];

const SOURCES = { qr: 'QR code', walk_in: 'Walk-in', appointment: 'Appointment' };
const RESULTS = {
  waiting: 'Waiting',
  serving: 'In room',
  done: 'Seen',
  missed: 'Missed turn',
  cancelled: 'Cancelled',
};

/** One line per token, for a spreadsheet. */
export function visitsCsv(
  { tokens, doctors }: Awaited<ReturnType<typeof loadVisits>>,
  timezone: string,
) {
  const clock = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: timezone,
  });
  const time = (date?: Date | null) => (date ? clock.format(date) : '');
  const minutes = (from?: Date | null, to?: Date | null) =>
    from && to ? Math.round(minutesBetween(from, to)) : '';

  const rows = tokens.map((token) => {
    const doctor = doctors.find(({ _id }) => _id.equals(token.doctor));
    return [
      token.day,
      `${doctor?.prefix}-${token.number}`,
      doctor?.name ?? '',
      SOURCES[token.source],
      token.priority ? 'Yes' : 'No',
      time(token.createdAt),
      time(token.calledAt),
      time(token.finishedAt),
      minutes(token.createdAt, token.calledAt),
      token.status === 'done' ? minutes(token.calledAt, token.finishedAt) : '',
      RESULTS[token.status],
    ];
  });

  // Excel reads Hindi names correctly only when the file starts with this mark.
  return '\uFEFF' + [COLUMNS, ...rows].map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n';
}

function cell(value: string | number) {
  // A spreadsheet would run a text that starts like a formula.
  const text = String(value).replace(/^(?=[=+\-@\t\r])/, "'");
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}
