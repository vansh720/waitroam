import type { ComponentProps } from 'react';
import { Button } from '@/components/Button';
import type { Queue, QueueAction } from './queues';

type CallNextButtonProps = Omit<ComponentProps<typeof Button>, 'onClick'> & {
  queue: Queue;
  onAction: (action: QueueAction) => void;
};

/** Ends the current visit or break and calls the next patient, if there is one. */
export function CallNextButton({ queue, onAction, ...props }: CallNextButtonProps) {
  return (
    <Button
      onClick={(event) => {
        // The second click of a double click would call one more patient.
        if (event.detail > 1) return;
        const current = queue.serving?.id ?? null;
        onAction({ type: 'next', doctorId: queue.doctor.id, current });
      }}
      {...props}
    />
  );
}
