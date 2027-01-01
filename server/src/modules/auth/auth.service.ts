import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import { env } from '../../config/env.js';
import { AppError } from '../../lib/app-error.js';
import { ClinicModel, type Clinic } from '../clinics/clinic.model.js';
import { StaffModel, type StaffRole } from '../staff/staff.model.js';

export const SESSION_HOURS = 12;
const HASH_ROUNDS = 11;

/** What the rest of the app knows about the signed-in person. */
export type SessionStaff = {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  doctorId: string | null;
  clinic: { id: string; name: string; slug: string; timezone: string };
};

export function hashPassword(password: string) {
  return bcrypt.hash(password, HASH_ROUNDS);
}

// Compared when the email is unknown, so both cases take the same time
// and nobody can find out which emails have an account.
const unusedHash = hashPassword('no account has this password');

export async function login(email: string, password: string) {
  const staff = await StaffModel.findOne({ email, isActive: true }).select('+passwordHash').lean();
  const matches = await bcrypt.compare(password, staff?.passwordHash ?? (await unusedHash));

  if (!staff || !matches) {
    throw new AppError(401, 'WRONG_LOGIN', 'Email or password is wrong.');
  }
  return staff._id.toString();
}

export function createSessionToken(staffId: string) {
  return jwt.sign({}, env.JWT_SECRET, { subject: staffId, expiresIn: `${SESSION_HOURS}h` });
}

/** Returns the staff id, or null when the token is missing, expired or changed. */
export function readSessionToken(token: unknown) {
  if (typeof token !== 'string') return null;
  try {
    const { sub } = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
    return typeof sub === 'string' && Types.ObjectId.isValid(sub) ? sub : null;
  } catch {
    return null;
  }
}

/** Reads from the database each time, so removing someone signs them out at once. */
export async function findSessionStaff(staffId: string): Promise<SessionStaff | null> {
  const staff = await StaffModel.findOne({ _id: staffId, isActive: true })
    .populate<{ clinic: (Clinic & { _id: Types.ObjectId }) | null }>({
      path: 'clinic',
      model: ClinicModel,
    })
    .lean();
  if (!staff?.clinic) return null;

  return {
    id: staff._id.toString(),
    name: staff.name,
    email: staff.email,
    role: staff.role,
    doctorId: staff.doctor?.toString() ?? null,
    clinic: {
      id: staff.clinic._id.toString(),
      name: staff.clinic.name,
      slug: staff.clinic.slug,
      timezone: staff.clinic.timezone,
    },
  };
}
