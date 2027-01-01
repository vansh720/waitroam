import { hourText } from '@/lib/format';
import { weekdayName, type Period, type Report } from './reports';

/** Below this, in minutes, the wait is nothing to worry about. */
const SHORT_WAIT = 15;

const partOfDay = (hour: number) => (hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening');

/** The one thing to take away from the page, in a sentence. */
export function LongestWait({ longest, period }: Pick<Report, 'longest'> & { period: Period }) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-x-10 gap-y-6 rounded-3xl bg-wait p-6 text-white sm:p-8">
      <div className="min-w-64 flex-1">
        <h2 className="text-3xl font-bold tracking-tight text-balance">{title(longest, period)}</h2>
        <p className="mt-2 text-lg">{advice(longest, period)}</p>
      </div>
      {longest && (
        <p className="sm:text-right">
          <span className="block text-7xl token-number whitespace-nowrap">
            {longest.averageWait} min
          </span>
          <span className="mt-3 block">
            average wait, {weekdayName(longest.weekday)} {hourText(longest.hour)}
          </span>
        </p>
      )}
    </section>
  );
}

function title(longest: Report['longest'], period: Period) {
  if (!longest) return 'Not enough visits yet';
  if (longest.averageWait < SHORT_WAIT) return 'Nobody waits long';

  const time = `${weekdayName(longest.weekday)} ${partOfDay(longest.hour)}`;
  // One week has a single Monday, which does not say much about Mondays.
  return period === 'week' ? `${time} had the longest wait` : `${time}s have the longest wait`;
}

function advice(longest: Report['longest'], period: Period) {
  if (!longest) return 'After a few more patients you will see here when people wait the longest.';
  if (longest.averageWait < SHORT_WAIT) return 'Even the busiest hour moves quickly.';

  const rush = `from ${hourText(longest.from)} to ${hourText(longest.to)}`;
  return period === 'week'
    ? `One more doctor ${rush} would have helped the most.`
    : `One more doctor ${rush} would help the most.`;
}
