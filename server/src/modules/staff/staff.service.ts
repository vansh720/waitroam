import type { Types } from 'mongoose';
import { AppError } from '../../lib/app-error.js';
import { isDuplicate } from '../../lib/duplicate.js';
import { hashPassword } from '../auth/auth.service.js';
import { StaffModel, type Staff, type StaffRole } from './staff.model.js';

export const staffView = (staff: Staff & { _id: Types.ObjectId }) => ({
  id: staff._id.toString(),
  name: staff.name,
  email: staff.email,
  role: staff.role,
});

type NewStaff = {
  clinic: Types.ObjectId;
  name: string;
  email: string;
  password: string;
  role: StaffRole;
  doctor?: Types.ObjectId;
};

/** One email is one login, in every clinic. `emailField` is what the form calls it. */
export async function addStaff({ password, ...details }: NewStaff, emailField = 'email') {
  const passwordHash = await hashPassword(password);
  try {
    return await StaffModel.create({ ...details, passwordHash });
  } catch (error) {
    if (!isDuplicate(error)) throw error;
    const message = 'This email already has a login';
    throw new AppError(409, 'EMAIL_TAKEN', message, { [emailField]: message });
  }
}
