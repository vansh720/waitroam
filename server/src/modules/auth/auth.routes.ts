import { Router } from 'express';
import { ipKeyGenerator } from 'express-rate-limit';
import { limitRequests } from '../../lib/limit.js';
import { validate } from '../../lib/validate.js';
import { endSession, startSession } from './auth.cookie.js';
import { currentStaff, requireAuth } from './auth.middleware.js';
import { changePasswordSchema, loginSchema } from './auth.schema.js';
import { changeOwnPassword, login } from './auth.service.js';

/** Ten wrong passwords for one account, then a 15 minute pause. */
const wrongPasswords = {
  minutes: 15,
  limit: 10,
  skipSuccessfulRequests: true,
  message: 'Too many tries. Please wait 15 minutes.',
};

const loginLimiter = limitRequests({
  ...wrongPasswords,
  keyGenerator: (req) =>
    `${ipKeyGenerator(req.ip ?? '')}:${String(req.body?.email).trim().toLowerCase()}`,
});
const passwordLimiter = limitRequests({
  ...wrongPasswords,
  keyGenerator: (req) => currentStaff(req).id,
});

export const authRouter = Router();

authRouter.post('/login', loginLimiter, async (req, res) => {
  const { email, password } = validate(loginSchema, req.body);
  await startSession(res, await login(email, password));
});

authRouter.post('/logout', (_req, res) => endSession(res));

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ staff: currentStaff(req) });
});

/** Signs the person out everywhere else. This browser gets a new session. */
authRouter.put('/password', requireAuth, passwordLimiter, async (req, res) => {
  const { current, next } = validate(changePasswordSchema, req.body);
  await startSession(res, await changeOwnPassword(currentStaff(req).id, current, next));
});
