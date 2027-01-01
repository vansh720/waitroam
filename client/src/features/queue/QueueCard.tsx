import { Undo2 } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { ErrorNote } from '@/components/ErrorNote';
import { errorMessage } from '@/lib/api';
import { formatTime, timesText } from '@/lib/format';
import { InRoom } from './InRoom';
import { useQueueAction, type Queue, type WaitingToken } from './queues';
import { TokenOptions } from './TokenOptions';
import { TokenRow } from './TokenRow';

type QueueCardProps = {
  queue: Queue;
  timezone: string;
  onShowSlip: (token: WaitingToken) => void;
};

/** One doctor's line. */
export function QueueCard({ queue, timezone, onShowSlip }: QueueCardProps) {
  const { doctor, waiting, missed, minutesPerPatient } = queue;
  const action = useQueueAction();
  const [openId, setOpenId] = useState<string | null>(null);
  // Found again on every update, so the box closes by itself when the patient is called.
  const openToken = waiting.find((token) => token.id === openId);

  return (
    <article className="@container flex flex-col gap-4 rounded-3xl border border-line bg-card p-4.5">
      <header className="flex items-start justify-between gap-3 px-0.5">
        <div className="min-w-0 leading-snug">
          <h2 className="truncate text-xl font-bold">{doctor.name}</h2>
          <p className="text-mute">
            {doctor.room}, about {minutesPerPatient} min per patient
          </p>
        </div>
        <Badge>{waiting.length} waiting</Badge>
      </header>

      <InRoom queue={queue} busy={action.isPending} onAction={action.mutate} />

      {action.isError && <ErrorNote>{errorMessage(action.error)}</ErrorNote>}

      {waiting.length > 0 && (
        <ol aria-label={`Waiting for ${doctor.name}`}>
          {waiting.map((token, index) => (
            <TokenRow
              key={token.id}
              token={token}
              timezone={timezone}
              isNext={index === 0}
              onOptions={() => setOpenId(token.id)}
            />
          ))}
        </ol>
      )}

      {missed.length > 0 && (
        <ul aria-label="Missed their turn" className="mt-auto flex flex-col gap-2.5">
          {missed.map((token) => (
            <li
              key={token.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-field py-2.5 pr-2.5 pl-4"
            >
              <div className="min-w-0 leading-snug">
                <p className="truncate font-semibold">
                  {token.code} {token.patientName}
                </p>
                <p className="text-mute">
                  {token.finishedAt && `Missed at ${formatTime(token.finishedAt, timezone)}, `}
                  called {timesText(token.callCount)}
                </p>
              </div>
              <Button
                variant="outline"
                busy={action.isPending}
                aria-label={`Put ${token.code} back in line`}
                onClick={() => action.mutate({ type: 'put-back', tokenId: token.id })}
              >
                <Undo2 className="size-5" aria-hidden="true" />
                Put back
              </Button>
            </li>
          ))}
        </ul>
      )}

      {openToken && (
        <TokenOptions
          token={openToken}
          timezone={timezone}
          onAction={action.mutate}
          onShowSlip={() => onShowSlip(openToken)}
          onClose={() => setOpenId(null)}
        />
      )}
    </article>
  );
}
