import type { Queue } from './queues';

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

/** The whole clinic's day in four numbers. */
export function DayStats({ queues }: { queues: Queue[] }) {
  const called = sum(queues.map((queue) => queue.called));
  const waited = sum(queues.map((queue) => (queue.averageWait ?? 0) * queue.called));

  const stats = [
    { value: sum(queues.map((queue) => queue.waiting.length)), label: 'waiting now' },
    { value: sum(queues.map((queue) => queue.seen)), label: 'seen today' },
    called > 0 && { value: `${Math.round(waited / called)} min`, label: 'average wait' },
    { value: sum(queues.map((queue) => queue.missed.length)), label: 'missed turn' },
  ].filter((stat) => stat !== false);

  return (
    <dl className="flex flex-wrap gap-x-9 gap-y-3">
      {stats.map(({ value, label }) => (
        <div key={label} className="flex flex-row-reverse items-center gap-2.5">
          <dt className="w-min leading-tight text-mute">{label}</dt>
          <dd className="pt-1 text-4xl token-number whitespace-nowrap">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
