import { useState } from 'react';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { formatPhone, formatTime } from '@/lib/format';
import type { QueueAction, WaitingToken } from './queues';
import { SOURCES } from './sources';

type TokenOptionsProps = {
  token: WaitingToken;
  timezone: string;
  onAction: (action: QueueAction) => void;
  onShowSlip: () => void;
  onClose: () => void;
};

/** What the desk can see and do for one waiting patient. */
export function TokenOptions({
  token,
  timezone,
  onAction,
  onShowSlip,
  onClose,
}: TokenOptionsProps) {
  const [isCancelling, setIsCancelling] = useState(false);

  // The result shows in the line behind the box, so the box can close right away.
  function run(action: QueueAction) {
    onAction(action);
    onClose();
  }

  if (isCancelling) {
    return (
      <Dialog key="cancel" title={`Cancel token ${token.code}?`} onClose={onClose}>
        <p className="mt-1.5 text-lg text-mute">
          {token.patientName} will lose their place in line.
        </p>
        <div className="mt-6 flex flex-col gap-2.5">
          <Button onClick={() => setIsCancelling(false)}>Keep the token</Button>
          <Button variant="danger" onClick={() => run({ type: 'cancel', tokenId: token.id })}>
            Yes, cancel it
          </Button>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog
      key="options"
      title={`${token.code} ${token.patientName ?? ''}`}
      onClose={onClose}
      closeLabel="Close"
    >
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-lg">
        <dt className="text-mute">Mobile</dt>
        <dd className="font-semibold">
          {token.phone ? (
            <a href={`tel:+91${token.phone}`} className="underline underline-offset-4">
              {formatPhone(token.phone)}
            </a>
          ) : (
            'Not given'
          )}
        </dd>
        <dt className="text-mute">Joined by</dt>
        <dd className="font-semibold">{SOURCES[token.source].label}</dd>
        <dt className="text-mute">Expected at</dt>
        <dd className="font-semibold">{formatTime(token.expectedAt, timezone)}</dd>
      </dl>
      <div className="mt-6 flex flex-col gap-2.5">
        <Button
          onClick={() => run({ type: 'priority', tokenId: token.id, priority: !token.priority })}
        >
          {token.priority ? 'Remove priority' : 'Make priority'}
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            onClose();
            onShowSlip();
          }}
        >
          Show token slip
        </Button>
        <Button variant="danger" onClick={() => setIsCancelling(true)}>
          Cancel token
        </Button>
      </div>
    </Dialog>
  );
}
