import { z } from 'zod';
import { text } from '../../lib/fields.js';

const MINUTES = 'Enter a number from 1 to 120';

export const doctorSchema = z.object({
  name: text("Enter the doctor's name", 80),
  speciality: text('Enter a speciality', 80),
  room: text('Enter a room', 20),
  minutesPerPatient: z.number(MINUTES).int(MINUTES).min(1, MINUTES).max(120, MINUTES),
});

export const doctorChangesSchema = doctorSchema.extend({ isActive: z.boolean() }).partial();
