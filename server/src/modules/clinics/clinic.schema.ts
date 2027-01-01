import { z } from 'zod';
import { email, newPassword, text } from '../../lib/fields.js';
import { doctorSchema } from '../doctors/doctor.schema.js';

function isTimezone(value: string) {
  try {
    return Boolean(new Intl.DateTimeFormat('en', { timeZone: value }));
  } catch {
    return false;
  }
}

export const clinicSchema = z.object({
  name: text("Enter your clinic's name", 80),
  address: z.string().trim().max(200, 'Use at most 200 characters').default(''),
});

/** Everything a new clinic needs to give its first token. */
export const newClinicSchema = z.object({
  clinic: clinicSchema.extend({
    timezone: z.string().refine(isTimezone, 'This time zone is not known').optional(),
  }),
  doctor: doctorSchema,
  admin: z.object({ name: text('Enter your name', 80), email, password: newPassword }),
});
