import { Check, Coffee, Megaphone } from 'lucide-react';
import { Button } from '@/components/Button';
import { formatTime, timesText } from '@/lib/format';
import { CallNextButton } from './CallNextButton';
import type { Queue, QueueAction } from './queues';

type InRoomProps = {
  queue: Queue;
  timezone: string;
  busy: boolean;
  onAction: (action: QueueAction) => void;
};

/** Who is with the doctor, and the button that moves the line. */
export function InRoom({ queue, timezone, busy, onAction }: InRoomProps) {
  const { serving, waiting, breakUntil } = queue;
  const next = waiting[0];

  if (!serving) {
    return (
      <section className="flex min-h-50 flex-col rounded-2xl border border-line bg-field p-4.5">
        <h3 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight">
          {breakUntil && <Coffee className="size-6 shrink-0" aria-hidden="true" />}
          {breakUntil ? `On a break until ${formatTime(breakUntil, timezone)}` : 'The room is free'}
        </h3>
        <p className="mt-1 mb-4 text-lg text-mute">
          {next ? `${next.patientName ?? next.code} is next.` : 'No one is waiting.'}
        </p>
        {(next || breakUntil) && (
          <CallNextButton className="mt-auto" busy={busy} queue={queue} onAction={onAction}>
            {next && <Megaphone className="size-5" aria-hidden="true" />}
            {nextLabel(queue)}
          </CallNextButton>
        )}
      </section>
    );
  }

  return (
    <section className="flex min-h-50 flex-col rounded-2xl bg-now p-4.5 text-now-deep">
      <h3 className="font-semibold">In room now</h3>
      <div className="mt-4 mb-5 flex items-end justify-between gap-4" aria-live="polite">
        <p className="text-7xl token-number whitespace-nowrap">{serving.code}</p>
        <div className="min-w-0 text-right leading-snug">
          <p className="truncate text-lg font-bold">{serving.patientName}</p>
          <p>{Math.floor(serving.secondsInside / 60)} min so far</p>
          {serving.callCount > 1 && <p>called {timesText(serving.callCount)}</p>}
        </div>
      </div>
      <div className="mt-auto flex flex-wrap gap-2.5">
        <CallNextButton
          variant="now"
          className="grow-[3] basis-full @md:basis-auto"
          busy={busy}
          queue={queue}
          onAction={onAction}
        >
          {next ? (
            <Megaphone className="size-5" aria-hidden="true" />
          ) : (
            <Check className="size-5" aria-hidden="true" />
          )}
          {next ? `Call ${next.code}` : 'Finish visit'}
        </CallNextButton>
        <Button
          variant="nowOutline"
          className="grow"
          busy={busy}
          onClick={() => onAction({ type: 'call-again', tokenId: serving.id })}
        >
          Call again
        </Button>
        <Button
          variant="nowOutline"
          className="grow"
          busy={busy}
          onClick={() => onAction({ type: 'missed', tokenId: serving.id })}
        >
          Not here
        </Button>
      </div>
    </section>
  );
}

/** What the "next" button does while the room is empty. */
export function nextLabel({ waiting, breakUntil }: Queue) {
  const next = waiting[0];
  if (!breakUntil) return `Call ${next?.code}`;
  return next ? `End break, call ${next.code}` : 'End break';
}
