import { formatTime } from '@/lib/format';
import { MissedList } from '../MissedList';
import type { Queue, QueueAction } from '../queues';
import { SOURCES } from '../sources';

type UpNextProps = {
  queue: Queue;
  timezone: string;
  busy: boolean;
  onAction: (action: QueueAction) => void;
};

export function UpNext({ queue, timezone, busy, onAction }: UpNextProps) {
  const { waiting, missed, newToken } = queue;

  return (
    <section className="flex flex-col gap-4 rounded-4xl border border-line bg-card p-5">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-xl font-bold">Up next</h2>
        <p className="text-mute">{waiting.length} waiting</p>
      </div>

      {waiting.length === 0 && <p className="text-lg text-mute">No one is waiting.</p>}

      <ol>
        {waiting.map((token, index) => {
          const isNext = index === 0;
          return (
            <li
              key={token.id}
              className={`flex items-center gap-4 px-3.5 ${
                isNext
                  ? 'min-h-20 rounded-2xl bg-soon text-soon-deep'
                  : 'min-h-17 border-b border-line'
              }`}
            >
              <span
                className={`w-16 shrink-0 pt-1 token-number whitespace-nowrap ${isNext ? 'text-4xl' : 'text-3xl'}`}
              >
                {token.code}
              </span>
              <span className="min-w-0 flex-1 leading-tight">
                <span className="line-clamp-2 text-lg leading-tight font-semibold wrap-anywhere">
                  {token.patientName}
                </span>
                <span className={isNext ? '' : 'text-mute'}>
                  {token.priority ? 'Priority' : SOURCES[token.source].label}
                </span>
              </span>
              <time
                dateTime={token.expectedAt}
                className={`shrink-0 tabular-nums ${isNext ? 'font-semibold' : 'text-mute'}`}
              >
                {formatTime(token.expectedAt, timezone)}
              </time>
            </li>
          );
        })}
      </ol>

      <MissedList tokens={missed} timezone={timezone} busy={busy} onAction={onAction} />

      {waiting.length > 0 && (
        <p className={`text-mute ${missed.length === 0 ? 'mt-auto' : ''}`}>
          At this pace you finish at {formatTime(newToken.expectedAt, timezone)}.
        </p>
      )}
    </section>
  );
}
