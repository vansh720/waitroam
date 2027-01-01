import { Card } from '@/components/Card';
import type { Report } from './reports';

/** How long one visit takes with each doctor. */
export function VisitTimes({ visitTimes }: Pick<Report, 'visitTimes'>) {
  const longest = Math.max(...visitTimes.map(({ minutes }) => minutes));

  return (
    <Card title="Time per patient" className="md:max-xl:col-span-2">
      {visitTimes.length === 0 ? (
        <p className="mt-3 text-lg text-mute">No visits in these days.</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {visitTimes.map(({ doctor, minutes }) => (
            <li
              key={doctor}
              className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 sm:grid-cols-[9.5rem_1fr_auto]"
            >
              <span className="truncate" title={doctor}>
                {doctor}
              </span>
              <span aria-hidden="true" className="max-sm:order-last max-sm:col-span-2">
                <span
                  className="block h-3.5 rounded-r-[4px] bg-wait"
                  style={{ width: `${(minutes / longest) * 100}%` }}
                />
              </span>
              <span className="min-w-14 text-right font-bold">{minutes} min</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
