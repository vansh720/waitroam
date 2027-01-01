import type { CSSProperties } from 'react';
import { Card } from '@/components/Card';
import { hourText } from '@/lib/format';
import { weekdayName, type HourWait } from './reports';

const unique = (values: number[]) => [...new Set(values)].sort((a, b) => a - b);

/** Above this much of the way from short to long, the other text colour is easier to read. */
const INK_SWITCH = 0.62;

/**
 * Average wait for each weekday and hour. Hours without any patients are left out. On a phone the
 * table is turned around, so the hours go down and every weekday fits next to the others.
 */
export function WaitHeatmap({ hours }: { hours: HourWait[] }) {
  const columns = unique(hours.map(({ hour }) => hour));
  const weekdays = unique(hours.map(({ weekday }) => weekday));
  const waits = hours.map(({ averageWait }) => averageWait);
  const min = Math.min(...waits);
  const max = Math.max(...waits);

  return (
    <Card
      title="When people wait the longest"
      subtitle="Average wait in minutes, by the hour they came"
      className="flex flex-1 flex-col"
      aside={
        hours.length > 0 && (
          <p className="flex items-center gap-2.5 text-mute">
            <span className="sr-only">Colours go from</span>
            {min}
            <span
              className="h-2.5 w-24 rounded-full bg-linear-to-r from-(--heat-low) to-(--heat-high) sm:w-30"
              aria-hidden="true"
            />
            <span className="sr-only">to</span>
            {max} min
          </p>
        )
      }
    >
      {hours.length === 0 ? (
        <p className="mt-5 text-lg text-mute">Nobody was called in these days.</p>
      ) : (
        <div
          role="table"
          aria-label="Average wait in minutes, by weekday and hour"
          style={{ '--hours': columns.length, '--days': weekdays.length } as CSSProperties}
          className="mt-5 grid flex-1 grid-flow-col grid-cols-[auto_repeat(var(--days),minmax(0,1fr))] grid-rows-[auto_repeat(var(--hours),2.75rem)] gap-1 sm:grid-flow-row sm:auto-rows-[minmax(3.5rem,1fr)] sm:grid-cols-[3.5rem_repeat(var(--hours),minmax(0,1fr))] sm:grid-rows-[auto]"
        >
          <div role="row" className="contents">
            <span role="columnheader">
              <span className="sr-only">Day</span>
            </span>
            {columns.map((hour) => (
              <span
                key={hour}
                role="columnheader"
                className="flex items-center pr-2 whitespace-nowrap text-mute sm:items-end sm:justify-center sm:pr-0 sm:pb-1.5"
              >
                {hourText(hour)}
              </span>
            ))}
          </div>
          {weekdays.map((weekday) => (
            <div key={weekday} role="row" className="contents">
              <span
                role="rowheader"
                className="flex items-center justify-center font-semibold sm:justify-start"
              >
                <span aria-hidden="true">{weekdayName(weekday).slice(0, 3)}</span>
                <span className="sr-only">{weekdayName(weekday)}</span>
              </span>
              {columns.map((hour) => (
                <Cell
                  key={hour}
                  wait={hours.find((cell) => cell.weekday === weekday && cell.hour === hour)}
                  min={min}
                  max={max}
                />
              ))}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

function Cell({ wait, min, max }: { wait: HourWait | undefined; min: number; max: number }) {
  if (!wait) {
    return (
      <span role="cell" className="rounded-xl border border-dashed border-line">
        <span className="sr-only">Nobody came</span>
      </span>
    );
  }

  const level = max === min ? 0.5 : (wait.averageWait - min) / (max - min);
  return (
    <span
      role="cell"
      title={`${weekdayName(wait.weekday)} ${hourText(wait.hour)}: ${wait.averageWait} min, ${wait.called} ${wait.called === 1 ? 'patient' : 'patients'}`}
      className="grid place-items-center rounded-xl pt-0.5 text-xl font-bold"
      style={{
        background: `color-mix(in oklab, var(--heat-high) ${Math.round(level * 100)}%, var(--heat-low))`,
        color: `var(${level > INK_SWITCH ? '--heat-high-ink' : '--heat-low-ink'})`,
      }}
    >
      {wait.averageWait}
    </span>
  );
}
