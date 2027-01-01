import { Router, type CookieOptions } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { env } from '../../config/env.js';
import { AppError } from '../../lib/app-error.js';
import { validate } from '../../lib/validate.js';
import { currentStaff, requireAuth, SESSION_COOKIE } from './auth.middleware.js';
import { loginSchema } from './auth.schema.js';
import { createSessionToken, findSessionStaff, login, SESSION_HOURS } from './auth.service.js';

// JavaScript cannot read the cookie, and other sites cannot send it.
const cookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: env.NODE_ENV === 'production',
  path: '/',
};

/** Ten wrong passwords for one account from one place, then a 15 minute pause. */
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) =>
    `${ipKeyGenerator(req.ip ?? '')}:${String(req.body?.email).trim().toLowerCase()}`,
  handler: (_req, _res, next) =>
    next(new AppError(429, 'TOO_MANY_TRIES', 'Too many tries. Please wait 15 minutes.')),
});

export const authRouter = Router();

authRouter.post('/login', loginLimiter, async (req, res) => {
  const { email, password } = validate(loginSchema, req.body);
  const staffId = await login(email, password);

  res.cookie(SESSION_COOKIE, createSessionToken(staffId), {
    ...cookieOptions,
    maxAge: SESSION_HOURS * 60 * 60 * 1000,
  });
  res.json({ staff: await findSessionStaff(staffId) });
});

authRouter.post('/logout', (_req, res) => {
  res.clearCookie(SESSION_COOKIE, cookieOptions);
  res.status(204).end();
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ staff: currentStaff(req) });
});
