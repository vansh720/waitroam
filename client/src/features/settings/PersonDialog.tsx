import { useState, type FormEvent } from 'react';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { ErrorNote } from '@/components/ErrorNote';
import { PasswordField } from '@/components/PasswordField';
import { formErrors } from '@/lib/api';
import { useRemovePerson, useSetPassword, type Person } from './settings';

/** A new password for someone who forgot theirs, or the end of their access. */
export function PersonDialog({ person, onClose }: { person: Person; onClose: () => void }) {
  const [isRemoving, setIsRemoving] = useState(false);
  const setPassword = useSetPassword(person.id);
  const remove = useRemovePerson(person.id);
  const { fields, message } = formErrors(setPassword.error);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get('password'));
    setPassword.mutate(password, { onSuccess: onClose });
  }

  if (isRemoving) {
    return (
      <Dialog key="remove" title={`Remove ${person.name}?`} onClose={onClose}>
        <p className="mt-1.5 text-lg text-mute">
          They are signed out at once and cannot sign in again. The queue and the analytics stay as
          they are.
        </p>
        <div className="mt-6 flex flex-col gap-2.5">
          {remove.isError && <ErrorNote>{formErrors(remove.error).message}</ErrorNote>}
          <Button onClick={() => setIsRemoving(false)}>Keep them</Button>
          <Button
            variant="danger"
            busy={remove.isPending}
            onClick={() => remove.mutate(undefined, { onSuccess: onClose })}
          >
            Yes, remove
          </Button>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog key="person" title={person.name} onClose={onClose} closeLabel="Close">
      <p className="mt-0.5 wrap-anywhere text-mute">{person.email}</p>
      <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4">
        <PasswordField
          label="New password"
          name="password"
          autoComplete="new-password"
          startVisible
          hint="Tell it to them. It signs them out on every device."
          error={fields.password}
        />
        {message && <ErrorNote>{message}</ErrorNote>}
        <Button type="submit" busy={setPassword.isPending}>
          Save new password
        </Button>
      </form>
      <Button variant="danger" onClick={() => setIsRemoving(true)} className="mt-2.5 w-full">
        Remove from the team
      </Button>
    </Dialog>
  );
}
