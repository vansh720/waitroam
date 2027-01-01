import type { CookieOptions, Response } from 'express';
import { env } from '../../config/env.js';
import { createSessionToken, findSessionStaff, SESSION_HOURS } from './auth.service.js';

export const SESSION_COOKIE = 'waitroam_session';

// JavaScript cannot read the cookie, and other sites cannot send it.
const options: CookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: env.NODE_ENV === 'production',
  path: '/',
};

/** Signs this browser in and answers with the person. */
export async function startSession(
  res: Response,
  session: Parameters<typeof createSessionToken>[0],
) {
  res.cookie(SESSION_COOKIE, createSessionToken(session), {
    ...options,
    maxAge: SESSION_HOURS * 60 * 60 * 1000,
  });
  res.json({ staff: await findSessionStaff(session) });
}

export function endSession(res: Response) {
  res.clearCookie(SESSION_COOKIE, options);
  res.status(204).end();
}
