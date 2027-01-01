import { Card } from '@/components/Card';
import { shortDate } from '@/lib/format';
import type { Report } from './reports';

/** A round number at or above the highest value, so that half of it is round too. */
function topOf(values: number[]) {
  const highest = Math.max(...values);
  return [10, 20, 40, 60, 80, 100, 120, 160, 200].find((top) => top >= highest) ?? highest;
}

/** Is the wait getting shorter? One point for each of the last six weeks. */
export function WaitTrend({ weeks }: Pick<Report, 'weeks'>) {
  const known = weeks.flatMap(({ averageWait }, index) =>
    averageWait === null ? [] : { index, averageWait },
  );
  const top = topOf(known.map(({ averageWait }) => averageWait));
  const latest = weeks.at(-1)?.averageWait ?? null;

  if (known.length === 0) {
    return (
      <Card title="Average wait">
        <p className="mt-3 text-lg text-mute">No visits in the last 6 weeks.</p>
      </Card>
    );
  }

  const left = (index: number) => ((index + 0.5) / weeks.length) * 100;
  const down = (wait: number) => 100 - (wait / top) * 100;
  const columns = { gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` };

  return (
    <Card
      title="Average wait"
      subtitle="Last 6 weeks, in minutes"
      aside={latest !== null && <p className="text-5xl token-number">{latest}</p>}
    >
      <div className="relative mt-9 ml-8 h-36">
        {[top, top / 2, 0].map((value) => (
          <div
            key={value}
            className="absolute inset-x-0 border-t border-line"
            style={{ top: `${down(value)}%` }}
            aria-hidden="true"
          >
            <span className="absolute right-full -translate-y-1/2 pr-2.5 text-sm text-mute">
              {value}
            </span>
          </div>
        ))}

        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full overflow-visible"
          aria-hidden="true"
        >
          {known.slice(1).map((point, index) => {
            const before = known[index]!;
            // A week without patients leaves a gap in the line.
            if (point.index - before.index > 1) return null;
            return (
              <line
                key={point.index}
                x1={left(before.index)}
                y1={down(before.averageWait)}
                x2={left(point.index)}
                y2={down(point.averageWait)}
                vectorEffect="non-scaling-stroke"
                className="stroke-wait stroke-[2.5] [stroke-linecap:round]"
              />
            );
          })}
        </svg>

        <ol className="absolute inset-0 grid" style={columns}>
          {weeks.map(({ from, averageWait }, index) => {
            const isEnd = index === known[0]?.index || index === known.at(-1)?.index;
            return (
              <li key={from} className="group relative">
                <span className="sr-only">
                  Week from {shortDate(from)}:{' '}
                  {averageWait === null ? 'nobody came' : `${averageWait} minutes`}
                </span>
                {averageWait !== null && (
                  <span
                    aria-hidden="true"
                    className={`transition-opacity group-hover:opacity-100 ${isEnd ? '' : 'opacity-0'}`}
                  >
                    <span className="absolute inset-y-0 left-1/2 hidden w-px bg-line group-hover:block" />
                    <span
                      className="absolute left-1/2 size-3.5 -translate-1/2 rounded-full border-2 border-card bg-wait"
                      style={{ top: `${down(averageWait)}%` }}
                    />
                    <span
                      className="absolute left-1/2 -mt-3 -translate-x-1/2 -translate-y-full font-bold"
                      style={{ top: `${down(averageWait)}%` }}
                    >
                      {averageWait}
                    </span>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </div>
      <div
        className="mt-3 ml-8 grid text-center text-sm text-mute"
        style={columns}
        aria-hidden="true"
      >
        {weeks.map(({ from }) => (
          // A very small phone has room for every second date.
          <span key={from} className="whitespace-nowrap max-[22rem]:odd:invisible">
            {shortDate(from)}
          </span>
        ))}
      </div>
    </Card>
  );
}
