import { Types } from 'mongoose';
import { z } from 'zod';

export const objectId = z
  .string()
  .refine((value) => /^[a-f\d]{24}$/i.test(value), 'This id is not valid')
  .transform((value) => new Types.ObjectId(value));

const name = z.string().trim().min(1, 'Enter a name').max(80, 'Use a shorter name');

/** Accepts +91 98765 43210, 098765-43210 and 9876543210, and keeps the last ten digits. */
const phone = z
  .string()
  .transform((value) => value.replace(/\D/g, '').replace(/^(?:91|0)(?=\d{10}$)/, ''))
  .pipe(z.string().regex(/^[6-9]\d{9}$/, 'Enter a 10 digit mobile number'));

/** A patient who scanned the QR code. */
export const joinSchema = z.object({ doctorId: objectId, name, phone });

/** A patient added at the desk. */
export const addTokenSchema = z.object({
  name,
  phone: z.preprocess((value) => (value === '' ? undefined : value), phone.optional()),
  priority: z.boolean().default(false),
  source: z.enum(['walk_in', 'appointment']).default('walk_in'),
});

/** The patient the screen shows as inside, so a double click cannot skip somebody. */
export const callNextSchema = z.object({ current: objectId.nullable() });

/** The patient inside is done once the break starts. */
export const breakSchema = callNextSchema.extend({ minutes: z.number().int().min(5).max(180) });

export const prioritySchema = z.object({ priority: z.boolean() });
