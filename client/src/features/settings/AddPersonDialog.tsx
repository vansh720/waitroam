import { useState, type FormEvent } from 'react';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { ErrorNote } from '@/components/ErrorNote';
import { PasswordField } from '@/components/PasswordField';
import { SegmentedControl } from '@/components/SegmentedControl';
import { TextField } from '@/components/TextField';
import { formErrors } from '@/lib/api';
import { ROLES } from './roles';
import { useAddPerson, useDoctors, type Person } from './settings';

const roles = (['reception', 'doctor', 'admin'] as const).map((value) => ({
  value,
  label: ROLES[value].label,
}));

export function AddPersonDialog({ onClose }: { onClose: () => void }) {
  const add = useAddPerson();
  const doctors = useDoctors().data ?? [];
  const [role, setRole] = useState<Person['role']>('reception');
  const { fields, message } = formErrors(add.error);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? '');
    const login = { email: text('email'), password: text('password') };

    add.mutate(
      role === 'doctor'
        ? { ...login, role, doctorId: text('doctorId') }
        : { ...login, role, name: text('name') },
      { onSuccess: onClose },
    );
  }

  return (
    <Dialog title="Add a person" onClose={onClose} closeLabel="Close">
      <form onSubmit={handleSubmit} noValidate className="mt-5 flex flex-col gap-4">
        <div>
          <SegmentedControl label="Job" options={roles} value={role} onChange={setRole} />
          <p className="mt-2 text-mute">{ROLES[role].can}</p>
        </div>

        {role === 'doctor' ? (
          <div>
            <label htmlFor="doctorId" className="mb-1.5 block font-semibold">
              Which doctor?
            </label>
            <select
              id="doctorId"
              name="doctorId"
              className="h-13 w-full rounded-xl border-[1.5px] border-line bg-field px-3 text-lg"
            >
              {doctors.map((doctor) => (
                <option key={doctor.id} value={doctor.id}>
                  {doctor.name}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <TextField
            label="Name"
            name="name"
            autoComplete="off"
            maxLength={80}
            error={fields.name}
          />
        )}
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="off"
          error={fields.email}
        />
        <PasswordField
          label="First password"
          name="password"
          autoComplete="new-password"
          startVisible
          hint="Tell it to them. They can change it after signing in."
          error={fields.password}
        />
        {message && <ErrorNote>{message}</ErrorNote>}
        <Button type="submit" busy={add.isPending} className="mt-1">
          Add person
        </Button>
      </form>
    </Dialog>
  );
}
