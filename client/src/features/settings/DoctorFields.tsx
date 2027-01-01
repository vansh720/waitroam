import { useId } from 'react';
import { TextField } from '@/components/TextField';
import type { DoctorDetails } from './settings';

const SPECIALITIES = [
  'General physician',
  'Child specialist',
  'Skin specialist',
  'Dentist',
  'Eye specialist',
  'ENT specialist',
  'Gynaecologist',
  'Orthopaedic',
  'Physiotherapist',
];

type DoctorFieldsProps = {
  doctor?: DoctorDetails;
  errors: Record<string, string>;
  /** Goes in front of every field name, for a form that has other fields too. */
  prefix?: string;
};

export function DoctorFields({ doctor, errors, prefix = '' }: DoctorFieldsProps) {
  const listId = useId();
  const field = (name: keyof DoctorDetails) => ({
    name: prefix + name,
    error: errors[prefix + name],
  });

  return (
    <>
      <TextField
        label="Doctor's name"
        placeholder="Dr. Neha Rao"
        autoComplete="off"
        maxLength={80}
        defaultValue={doctor?.name}
        {...field('name')}
      />
      <TextField
        label="Speciality"
        placeholder="General physician"
        autoComplete="off"
        maxLength={80}
        list={listId}
        defaultValue={doctor?.speciality}
        {...field('speciality')}
      />
      <datalist id={listId}>
        {SPECIALITIES.map((speciality) => (
          <option key={speciality} value={speciality} />
        ))}
      </datalist>
      <div className="grid grid-cols-2 items-start gap-3">
        <TextField
          label="Room"
          autoComplete="off"
          maxLength={20}
          defaultValue={doctor?.room ?? 'Room 1'}
          {...field('room')}
        />
        <TextField
          label="Minutes per visit"
          type="number"
          inputMode="numeric"
          min={1}
          max={120}
          defaultValue={doctor?.minutesPerPatient ?? 8}
          {...field('minutesPerPatient')}
        />
      </div>
    </>
  );
}

export function readDoctor(form: FormData, prefix = ''): DoctorDetails {
  const text = (name: keyof DoctorDetails) => String(form.get(prefix + name));
  return {
    name: text('name'),
    speciality: text('speciality'),
    room: text('room'),
    minutesPerPatient: Number(text('minutesPerPatient')),
  };
}
