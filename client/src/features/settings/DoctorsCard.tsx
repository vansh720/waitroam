import { Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Dialog } from '@/components/Dialog';
import { ErrorNote } from '@/components/ErrorNote';
import { LoadState } from '@/components/LoadState';
import { Switch } from '@/components/Switch';
import { formErrors } from '@/lib/api';
import { DoctorFields, readDoctor } from './DoctorFields';
import { useDoctors, useSaveDoctor, type Doctor } from './settings';

export function DoctorsCard() {
  const query = useDoctors();
  const [open, setOpen] = useState<Doctor | 'new' | null>(null);

  return (
    <Card
      title="Doctors"
      subtitle="Each one has a line and a letter of their own"
      aside={
        <Button variant="outline" onClick={() => setOpen('new')}>
          <Plus className="size-5" aria-hidden="true" />
          Add a doctor
        </Button>
      }
    >
      {query.data ? (
        <ul className="mt-3 divide-y divide-line">
          {query.data.map((doctor) => (
            <li key={doctor.id} className="flex items-center gap-4 py-3.5">
              <span
                className={`grid size-13 shrink-0 place-items-center rounded-2xl pt-1 text-3xl token-number ${doctor.isActive ? 'bg-wait text-white' : 'bg-field text-mute'}`}
              >
                {doctor.prefix}
              </span>
              <div className="min-w-0 flex-1 leading-snug">
                <p className="text-lg font-semibold wrap-anywhere">{doctor.name}</p>
                <p className="text-mute">
                  {doctor.speciality}, {doctor.room}, {doctor.minutesPerPatient} min per visit
                </p>
              </div>
              {!doctor.isActive && <Badge>Off</Badge>}
              <Button
                variant="outline"
                onClick={() => setOpen(doctor)}
                aria-label={`Change ${doctor.name}`}
              >
                Change
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <LoadState query={query} text="Loading the doctors" />
      )}
      {open && (
        <DoctorDialog doctor={open === 'new' ? undefined : open} onClose={() => setOpen(null)} />
      )}
    </Card>
  );
}

function DoctorDialog({ doctor, onClose }: { doctor: Doctor | undefined; onClose: () => void }) {
  const save = useSaveDoctor(doctor?.id);
  const [isActive, setIsActive] = useState(doctor?.isActive ?? true);
  const { fields, message } = formErrors(save.error);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const details = readDoctor(new FormData(event.currentTarget));
    save.mutate(doctor ? { ...details, isActive } : details, { onSuccess: onClose });
  }

  return (
    <Dialog title={doctor?.name ?? 'Add a doctor'} onClose={onClose} closeLabel="Close">
      <form onSubmit={handleSubmit} noValidate className="mt-5 flex flex-col gap-4">
        <DoctorFields doctor={doctor} errors={fields} />
        {doctor && (
          <Switch
            label="Takes patients"
            hint="Turn off when the doctor is away or has left"
            checked={isActive}
            onChange={setIsActive}
          />
        )}
        {message && <ErrorNote>{message}</ErrorNote>}
        <Button type="submit" busy={save.isPending} className="mt-1">
          {doctor ? 'Save' : 'Add doctor'}
        </Button>
      </form>
    </Dialog>
  );
}
