import type { Request, RequestHandler } from 'express';
import { AppError } from '../../lib/app-error.js';
import type { StaffRole } from '../staff/staff.model.js';
import { SESSION_COOKIE } from './auth.cookie.js';
import { findSessionStaff, readSessionToken } from './auth.service.js';

const notSignedIn = () => new AppError(401, 'NOT_SIGNED_IN', 'Please sign in to continue.');

export const requireAuth: RequestHandler = async (req, _res, next) => {
  const session = readSessionToken(req.cookies[SESSION_COOKIE]);
  const staff = session && (await findSessionStaff(session));
  if (!staff) throw notSignedIn();

  req.staff = staff;
  next();
};

/** Use after requireAuth. Admins can do everything. */
export function requireRole(...roles: StaffRole[]): RequestHandler {
  return (req, _res, next) => {
    const { role } = currentStaff(req);
    if (role !== 'admin' && !roles.includes(role)) {
      throw new AppError(403, 'NOT_ALLOWED', 'Your account cannot do this.');
    }
    next();
  };
}

/** The signed-in person, for handlers that run after requireAuth. */
export function currentStaff(req: Request) {
  if (!req.staff) throw notSignedIn();
  return req.staff;
}
