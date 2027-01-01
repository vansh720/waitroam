import { Card } from '@/components/Card';
import { shortDate, shortWeekday } from '@/lib/format';
import type { Report } from './reports';

/** With more bars than this there is no room to write on each of them. */
const MAX_LABELS = 10;

/** One bar for each day. */
export function PatientsSeen({ days, seen }: Pick<Report, 'days' | 'seen'>) {
  const most = Math.max(1, ...days.map((day) => day.seen));
  const hasLabels = days.length <= MAX_LABELS;
  const columns = { gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` };

  return (
    <Card
      title="Patients seen"
      subtitle={`Each of the last ${days.length} days`}
      aside={<p className="text-5xl token-number">{seen}</p>}
    >
      <ol className="mt-9 grid h-36 border-b border-line" style={columns}>
        {days.map(({ day, seen: count }) => (
          <li key={day} className="group relative flex items-end justify-center px-px">
            <span className="sr-only">
              {shortWeekday(day)} {shortDate(day)}: {count}
            </span>
            <span
              aria-hidden="true"
              className={`relative w-full max-w-6 rounded-t-[4px] bg-wait group-hover:brightness-125 ${count > 0 ? 'min-h-0.5' : ''}`}
              style={{ height: `${(count / most) * 100}%` }}
            >
              <span
                className={`absolute bottom-full left-1/2 mb-1 -translate-x-1/2 font-bold whitespace-nowrap ${hasLabels ? '' : 'z-10 hidden rounded-lg bg-ink px-2.5 pt-1 pb-0.5 text-card group-hover:block'}`}
              >
                {hasLabels ? count : `${shortDate(day)}: ${count}`}
              </span>
            </span>
          </li>
        ))}
      </ol>
      <div className="mt-2 grid text-center text-sm text-mute" style={columns} aria-hidden="true">
        {days.map(({ day }) => (
          <span key={day} className="whitespace-nowrap">
            {hasLabels ? shortWeekday(day) : shortWeekday(day) === 'Mon' && <Monday day={day} />}
          </span>
        ))}
      </div>
    </Card>
  );
}

/** Wider than its own column, and centred on it. */
const Monday = ({ day }: { day: string }) => (
  <span className="relative left-1/2 inline-block -translate-x-1/2">{shortDate(day)}</span>
);
