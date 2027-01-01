import { Ticket } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { Button } from '@/components/Button';
import { ErrorNote } from '@/components/ErrorNote';
import { TextField } from '@/components/TextField';
import { ApiError, errorMessage } from '@/lib/api';
import { formatTime } from '@/lib/format';
import { useAddToken, type Doctor, type Queue, type WaitingToken } from './queues';

/** A priority patient goes in front of everyone who is not one. */
const expectedAt = ({ waiting, newToken }: Queue, priority: boolean) =>
  (priority && waiting.find((token) => !token.priority)?.expectedAt) || newToken.expectedAt;

type WalkInFormProps = {
  queues: Queue[];
  timezone: string;
  onAdded: (token: WaitingToken, doctor: Doctor) => void;
};

/** Gives a token to someone standing at the desk. */
export function WalkInForm({ queues, timezone, onAdded }: WalkInFormProps) {
  const nameField = useRef<HTMLInputElement>(null);
  const [priority, setPriority] = useState(false);
  const [chosen, setChosen] = useState(queues[0]?.doctor.id ?? '');
  const add = useAddToken();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);

    add.mutate(
      {
        doctorId: chosen,
        name: String(values.get('name')),
        phone: String(values.get('phone')),
        priority,
      },
      {
        onSuccess: ({ tokenId, queue }) => {
          form.reset();
          setPriority(false);
          // The slip gives the focus back to this field, ready for the next person.
          nameField.current?.focus();

          const token = queue.waiting.find(({ id }) => id === tokenId);
          if (token) onAdded(token, queue.doctor);
        },
      },
    );
  }

  const fields = add.error instanceof ApiError ? add.error.fields : {};
  const hasFieldErrors = Object.keys(fields).length > 0;

  return (
    <form
      id="walk-in"
      onSubmit={handleSubmit}
      noValidate
      className="flex scroll-mt-4 flex-col gap-5 rounded-3xl border border-line bg-card p-5"
    >
      <h2 className="text-xl font-bold">Add a walk-in</h2>

      <TextField
        ref={nameField}
        label="Name"
        name="name"
        autoComplete="off"
        maxLength={80}
        error={fields.name}
      />
      <TextField
        label="Mobile (optional)"
        name="phone"
        type="tel"
        inputMode="tel"
        autoComplete="off"
        error={fields.phone}
      />

      <fieldset>
        <legend className="mb-1.5 font-semibold">Doctor</legend>
        <div className="flex flex-col gap-2.5">
          {queues.map((queue) => (
            <label
              key={queue.doctor.id}
              className="flex min-h-13 cursor-pointer items-center justify-between gap-3 rounded-xl border-2 border-line px-4 py-2 transition-colors has-checked:border-wait has-checked:bg-wait-soft has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-wait"
            >
              <input
                type="radio"
                name="doctorId"
                value={queue.doctor.id}
                checked={chosen === queue.doctor.id}
                onChange={() => setChosen(queue.doctor.id)}
                className="sr-only"
              />
              <span className="min-w-0 font-semibold">{queue.doctor.name}</span>
              <span className="shrink-0 text-mute">
                at {formatTime(expectedAt(queue, priority), timezone)}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="flex cursor-pointer items-center justify-between gap-4">
        <span className="leading-snug">
          <span className="block font-semibold">Priority</span>
          <span className="text-mute">Emergency, elderly, pregnant</span>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={priority}
          onChange={(event) => setPriority(event.target.checked)}
          className="relative h-7.5 w-12.5 shrink-0 cursor-pointer appearance-none rounded-full bg-mute/40 transition-colors before:absolute before:top-0.75 before:left-0.75 before:size-6 before:rounded-full before:bg-white before:transition-transform checked:bg-wait checked:before:translate-x-5"
        />
      </label>

      {add.isError && !hasFieldErrors && <ErrorNote>{errorMessage(add.error)}</ErrorNote>}

      <Button type="submit" busy={add.isPending} className="min-h-14">
        <Ticket className="size-5" aria-hidden="true" />
        Give token
      </Button>
    </form>
  );
}
