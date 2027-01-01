import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import { env } from '../../config/env.js';
import { AppError } from '../../lib/app-error.js';
import { ClinicModel, type Clinic } from '../clinics/clinic.model.js';
import { StaffModel, type StaffRole } from '../staff/staff.model.js';

export const SESSION_HOURS = 12;
// Slow on purpose, so a stolen hash is hard to guess. The tests sign in often and need it quick.
const HASH_ROUNDS = env.NODE_ENV === 'test' ? 4 : 11;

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

type Session = { staffId: string; version: number };

export async function login(email: string, password: string): Promise<Session> {
  const staff = await StaffModel.findOne({ email, isActive: true }).select('+passwordHash').lean();
  const matches = await bcrypt.compare(password, staff?.passwordHash ?? (await unusedHash));

  if (!staff || !matches) {
    throw new AppError(401, 'WRONG_LOGIN', 'Email or password is wrong.');
  }
  return { staffId: staff._id.toString(), version: staff.sessionVersion ?? 0 };
}

/** Saves a new password and ends every session of this person. Returns the next session. */
export async function setPassword(staffId: string, password: string): Promise<Session> {
  const staff = await StaffModel.findOneAndUpdate(
    { _id: staffId },
    { $set: { passwordHash: await hashPassword(password) }, $inc: { sessionVersion: 1 } },
    { returnDocument: 'after' },
  );
  if (!staff) throw new AppError(404, 'NOT_FOUND', 'We could not find this person.');
  return { staffId, version: staff.sessionVersion };
}

export async function changeOwnPassword(staffId: string, current: string, next: string) {
  const staff = await StaffModel.findById(staffId).select('+passwordHash').lean();
  if (!staff || !(await bcrypt.compare(current, staff.passwordHash))) {
    const message = 'This is not your current password';
    throw new AppError(400, 'WRONG_PASSWORD', message, { current: message });
  }
  return setPassword(staffId, next);
}

export function createSessionToken({ staffId, version }: Session) {
  return jwt.sign({ version }, env.JWT_SECRET, {
    subject: staffId,
    expiresIn: `${SESSION_HOURS}h`,
  });
}

/** Returns the session, or null when the token is missing, expired or changed. */
export function readSessionToken(token: unknown): Session | null {
  if (typeof token !== 'string') return null;
  try {
    const { sub, version } = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
    }) as jwt.JwtPayload;
    return sub && Types.ObjectId.isValid(sub) ? { staffId: sub, version: version ?? 0 } : null;
  } catch {
    return null;
  }
}

/** Reads from the database each time, so removing someone signs them out at once. */
export async function findSessionStaff({
  staffId,
  version,
}: Session): Promise<SessionStaff | null> {
  const staff = await StaffModel.findOne({ _id: staffId, isActive: true })
    .populate<{ clinic: (Clinic & { _id: Types.ObjectId }) | null }>({
      path: 'clinic',
      model: ClinicModel,
    })
    .lean();
  // People who were added before this existed have no version yet.
  if (!staff?.clinic || (staff.sessionVersion ?? 0) !== version) return null;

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
