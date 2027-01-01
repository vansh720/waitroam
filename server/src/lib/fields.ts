/** Checks for input that several features share. */
import { Types } from 'mongoose';
import { z } from 'zod';

export const objectId = z
  .string()
  .refine((value) => /^[a-f\d]{24}$/i.test(value), 'This id is not valid')
  .transform((value) => new Types.ObjectId(value));

/** A short text that cannot be left empty. */
export const text = (ifEmpty: string, max: number) =>
  z.string().trim().min(1, ifEmpty).max(max, `Use at most ${max} characters`);

export const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email'));

/** bcrypt reads only the first 72 bytes, so a longer password would be weaker than it looks. */
export const newPassword = z
  .string()
  .min(8, 'Use at least 8 characters')
  .refine((value) => Buffer.byteLength(value) <= 72, 'Use a shorter password');
