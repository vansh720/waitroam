import type { Types } from 'mongoose';
import type { z } from 'zod';
import { AppError } from '../../lib/app-error.js';
import { announceChange } from '../queue/queue-events.js';
import { hasPatients, lineToday } from '../queue/queue.service.js';
import { StaffModel } from '../staff/staff.model.js';
import { DoctorModel, type Doctor } from './doctor.model.js';
import type { doctorChangesSchema, doctorSchema } from './doctor.schema.js';

const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];

export const doctorView = (doctor: Doctor & { _id: Types.ObjectId }) => ({
  id: doctor._id.toString(),
  name: doctor.name,
  speciality: doctor.speciality,
  room: doctor.room,
  prefix: doctor.prefix,
  minutesPerPatient: doctor.minutesPerPatient,
  isActive: doctor.isActive,
});

/** Gives the doctor the next letter that is free. A doctor who left keeps theirs. */
export async function addDoctor(clinic: Types.ObjectId, details: z.infer<typeof doctorSchema>) {
  const taken = await DoctorModel.distinct('prefix', { clinic });
  const prefix = LETTERS.find((letter) => !taken.includes(letter));
  if (!prefix) {
    throw new AppError(409, 'NO_LETTER_LEFT', 'A clinic can have at most 26 doctors.');
  }

  const doctor = await DoctorModel.create({ ...details, clinic, prefix });
  announceChange(clinic, doctor._id);
  return doctor;
}

export async function updateDoctor(
  doctor: Doctor & { _id: Types.ObjectId },
  clinic: { timezone: string },
  changes: z.infer<typeof doctorChangesSchema>,
) {
  if (changes.isActive === false && (await hasPatients(lineToday(doctor, clinic)))) {
    throw new AppError(
      409,
      'DOCTOR_HAS_PATIENTS',
      'Patients are still in line for this doctor. Turn the doctor off once the line is empty.',
    );
  }

  const updated = await DoctorModel.findByIdAndUpdate(doctor._id, changes, {
    returnDocument: 'after',
    runValidators: true,
  });
  // The doctor's own login shows the same name.
  if (changes.name) await StaffModel.updateMany({ doctor: doctor._id }, { name: changes.name });

  announceChange(doctor.clinic, doctor._id);
  return updated!;
}
