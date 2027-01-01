import { LogOut } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { ErrorNote } from '@/components/ErrorNote';
import { PasswordField } from '@/components/PasswordField';
import { formErrors } from '@/lib/api';
import { initials } from '@/lib/format';
import { useChangePassword, useLogout, type Staff } from './session';

/** The signed-in person in the corner of every staff page. Opens what they can do with their login. */
export function Account({ staff }: { staff: Staff }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={`Your account, ${staff.name}`}
        className="grid size-12 cursor-pointer place-items-center rounded-2xl bg-wait-soft pt-0.5 text-lg font-bold text-wait-ink transition hover:brightness-95 dark:hover:brightness-125"
      >
        {initials(staff.name)}
      </button>
      {isOpen && <AccountDialog staff={staff} onClose={() => setIsOpen(false)} />}
    </>
  );
}

function AccountDialog({ staff, onClose }: { staff: Staff; onClose: () => void }) {
  const logout = useLogout();
  const [step, setStep] = useState<'menu' | 'password' | 'changed'>('menu');

  return (
    <Dialog title={staff.name} onClose={onClose} closeLabel="Close">
      <p className="mt-0.5 wrap-anywhere text-mute">
        {staff.email}, {staff.clinic.name}
      </p>
      {step === 'password' ? (
        <PasswordForm onChanged={() => setStep('changed')} />
      ) : (
        <div className="mt-6 flex flex-col gap-2.5">
          {step === 'changed' && (
            <p role="status" className="mb-2 rounded-xl bg-field px-4 py-3 font-medium">
              Your password is changed. Other devices are signed out.
            </p>
          )}
          <Button variant="outline" onClick={() => setStep('password')}>
            Change password
          </Button>
          <Button variant="outline" onClick={() => logout.mutate()} busy={logout.isPending}>
            <LogOut className="size-5" aria-hidden="true" />
            Sign out
          </Button>
          {logout.isError && <ErrorNote>{formErrors(logout.error).message}</ErrorNote>}
        </div>
      )}
    </Dialog>
  );
}

function PasswordForm({ onChanged }: { onChanged: () => void }) {
  const change = useChangePassword();
  const { fields, message } = formErrors(change.error);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    change.mutate(
      { current: String(form.get('current')), next: String(form.get('next')) },
      { onSuccess: onChanged },
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4">
      <PasswordField
        label="Current password"
        name="current"
        autoComplete="current-password"
        error={fields.current}
        autoFocus
      />
      <PasswordField
        label="New password"
        name="next"
        autoComplete="new-password"
        error={fields.next}
      />
      {message && <ErrorNote>{message}</ErrorNote>}
      <Button type="submit" busy={change.isPending}>
        Change password
      </Button>
    </form>
  );
}
