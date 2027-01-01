import { ArrowRight, Check, Coffee, UserX, Volume2 } from 'lucide-react';
import { Button } from '@/components/Button';
import { formatTime, timesText } from '@/lib/format';
import { CallNextButton } from '../CallNextButton';
import { nextLabel } from '../InRoom';
import type { Queue, QueueAction } from '../queues';
import { VisitTimer } from './VisitTimer';

type CurrentPatientProps = {
  queue: Queue;
  timezone: string;
  asOf: number;
  busy: boolean;
  onAction: (action: QueueAction) => void;
};

const panel =
  '@container flex min-h-112 flex-col rounded-4xl p-5 sm:p-7 lg:sticky lg:top-5 lg:min-h-[calc(100dvh-10.5rem)] lg:self-start';
const mainButton = 'min-h-18 w-full rounded-2xl max-sm:text-2xl sm:min-h-21 sm:text-3xl';
const bigNumber = 'text-[min(14rem,42cqi)] token-number whitespace-nowrap';

/** The biggest thing on the doctor's screen: who is here now, and one button to go on. */
export function CurrentPatient({ queue, timezone, asOf, busy, onAction }: CurrentPatientProps) {
  const { serving, waiting, breakUntil } = queue;
  const next = waiting[0];

  if (!serving) {
    return (
      <section className={`${panel} border border-line bg-card`}>
        <div className="my-auto py-8">
          {breakUntil && <Coffee className="mb-6 size-14 text-mute" aria-hidden="true" />}
          <h2 className="text-5xl leading-none font-bold tracking-tight text-balance sm:text-6xl">
            {breakUntil
              ? `On a break until ${formatTime(breakUntil, timezone)}`
              : 'The room is free'}
          </h2>
          <p className="mt-4 text-xl text-mute">
            {next ? `${next.patientName ?? next.code} is next.` : 'No one is waiting.'}
          </p>
        </div>
        {(next || breakUntil) && (
          <CallNextButton className={mainButton} busy={busy} queue={queue} onAction={onAction}>
            {nextLabel(queue)}
            {next && <ArrowRight className="size-8" aria-hidden="true" />}
          </CallNextButton>
        )}
      </section>
    );
  }

  return (
    <section className={`${panel} bg-now text-now-deep`}>
      <div className="flex items-center justify-between gap-4 text-xl font-semibold">
        <h2>With you now</h2>
        <VisitTimer seconds={serving.secondsInside} asOf={asOf} />
      </div>
      <div className="my-auto py-8" aria-live="polite">
        <p className={bigNumber}>{serving.code}</p>
        <p className="mt-7 text-4xl leading-tight font-bold tracking-tight wrap-anywhere">
          {serving.patientName}
        </p>
        {serving.callCount > 1 && (
          <p className="mt-1 text-xl">Called {timesText(serving.callCount)}</p>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Button
          variant="nowOutline"
          className="min-h-14 max-sm:px-3"
          busy={busy}
          onClick={() => onAction({ type: 'call-again', tokenId: serving.id })}
        >
          <Volume2 className="size-5" aria-hidden="true" />
          Call again
        </Button>
        <Button
          variant="nowOutline"
          className="min-h-14 max-sm:px-3"
          busy={busy}
          onClick={() => onAction({ type: 'missed', tokenId: serving.id })}
        >
          <UserX className="size-5" aria-hidden="true" />
          Not here
        </Button>
        <CallNextButton
          variant="now"
          className={`${mainButton} col-span-2`}
          busy={busy}
          queue={queue}
          onAction={onAction}
        >
          {next ? `Done, call ${next.code}` : 'Done'}
          {next ? (
            <ArrowRight className="size-8" aria-hidden="true" />
          ) : (
            <Check className="size-8" aria-hidden="true" />
          )}
        </CallNextButton>
      </div>
    </section>
  );
}
