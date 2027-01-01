import { z } from 'zod';
import { email, newPassword, objectId, text } from '../../lib/fields.js';

const login = { email, password: newPassword };

export const newStaffSchema = z.discriminatedUnion('role', [
  z.object({ role: z.enum(['admin', 'reception']), name: text('Enter a name', 80), ...login }),
  // A doctor's login takes the name of the doctor it belongs to.
  z.object({ role: z.literal('doctor'), doctorId: objectId, ...login }),
]);

export const passwordSchema = z.object({ password: newPassword });
