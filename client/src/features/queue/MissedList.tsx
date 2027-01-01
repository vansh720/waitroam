import { Undo2 } from 'lucide-react';
import { Button } from '@/components/Button';
import { formatTime, timesText } from '@/lib/format';
import type { QueueAction, QueueToken } from './queues';

type MissedListProps = {
  tokens: QueueToken[];
  timezone: string;
  busy: boolean;
  onAction: (action: QueueAction) => void;
};

/** Patients who were not there when they were called. */
export function MissedList({ tokens, timezone, busy, onAction }: MissedListProps) {
  if (tokens.length === 0) return null;

  return (
    <ul aria-label="Missed their turn" className="mt-auto flex flex-col gap-2.5">
      {tokens.map((token) => (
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
            busy={busy}
            aria-label={`Put ${token.code} back in line`}
            onClick={() => onAction({ type: 'put-back', tokenId: token.id })}
          >
            <Undo2 className="size-5" aria-hidden="true" />
            Put back
          </Button>
        </li>
      ))}
    </ul>
  );
}
