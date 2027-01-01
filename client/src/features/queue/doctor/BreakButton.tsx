import { Coffee } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import type { Queue, QueueAction } from '../queues';

const LENGTHS = [
  { minutes: 10, label: '10 min' },
  { minutes: 15, label: '15 min' },
  { minutes: 30, label: '30 min' },
  { minutes: 60, label: '1 hour' },
];

type BreakButtonProps = {
  queue: Queue;
  busy: boolean;
  onAction: (action: QueueAction) => void;
};

/** Asks how long, so patients see when the line moves again. */
export function BreakButton({ queue, busy, onAction }: BreakButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { doctor, serving, breakUntil } = queue;

  return (
    <>
      <Button variant="outline" busy={busy} onClick={() => setIsOpen(true)}>
        <Coffee className="size-5" aria-hidden="true" />
        {breakUntil ? 'Change break' : 'Take a break'}
      </Button>

      {isOpen && (
        <Dialog title="How long is your break?" onClose={() => setIsOpen(false)} closeLabel="Close">
          <p className="mt-1.5 text-lg text-mute">
            {serving && `${serving.code} will be marked as done. `}
            Patients will see the new times.
          </p>
          <div className="mt-6 grid grid-cols-2 gap-2.5">
            {LENGTHS.map(({ minutes, label }) => (
              <Button
                key={minutes}
                variant="outline"
                className="min-h-16 text-xl"
                onClick={() => {
                  const current = serving?.id ?? null;
                  onAction({ type: 'break', doctorId: doctor.id, current, minutes });
                  setIsOpen(false);
                }}
              >
                {label}
              </Button>
            ))}
          </div>
        </Dialog>
      )}
    </>
  );
}
