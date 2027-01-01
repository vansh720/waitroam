import { z } from 'zod';
import { email, newPassword } from '../../lib/fields.js';

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password').max(200),
});

export const changePasswordSchema = z.object({
  current: z.string().min(1, 'Enter your current password').max(200),
  next: newPassword,
});
