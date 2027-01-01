import { Check, Megaphone } from 'lucide-react';
import type { MouseEvent } from 'react';
import { Button } from '@/components/Button';
import { timesText } from '@/lib/format';
import type { Queue, QueueAction } from './queues';

type InRoomProps = {
  queue: Queue;
  busy: boolean;
  onAction: (action: QueueAction) => void;
};

/** Who is with the doctor, and the button that moves the line. */
export function InRoom({ queue, busy, onAction }: InRoomProps) {
  const { doctor, serving, waiting } = queue;
  const next = waiting[0];

  function callNext(event: MouseEvent) {
    // The second click of a double click would call one more patient.
    if (event.detail > 1) return;
    onAction({ type: 'next', doctorId: doctor.id, current: serving?.id ?? null });
  }

  if (!serving) {
    return (
      <section className="flex min-h-50 flex-col rounded-2xl border border-line bg-field p-4.5">
        <h3 className="text-2xl font-bold tracking-tight">The room is free</h3>
        <p className="mt-1 text-lg text-mute">
          {next ? `${next.patientName ?? next.code} is next.` : 'No one is waiting.'}
        </p>
        {next && (
          <Button className="mt-auto" busy={busy} onClick={callNext}>
            <Megaphone className="size-5" aria-hidden="true" />
            Call {next.code}
          </Button>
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
          <p>{serving.minutesInside} min so far</p>
          {serving.callCount > 1 && <p>called {timesText(serving.callCount)}</p>}
        </div>
      </div>
      <div className="mt-auto flex flex-wrap gap-2.5">
        <Button
          variant="now"
          className="grow-[3] basis-full @md:basis-auto"
          busy={busy}
          onClick={callNext}
        >
          {next ? (
            <Megaphone className="size-5" aria-hidden="true" />
          ) : (
            <Check className="size-5" aria-hidden="true" />
          )}
          {next ? `Call ${next.code}` : 'Finish visit'}
        </Button>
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
