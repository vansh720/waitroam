import { rateLimit, type Options } from 'express-rate-limit';
import { AppError } from './app-error.js';

type Limit = { minutes: number; limit: number; message: string } & Partial<
  Pick<Options, 'keyGenerator' | 'skipSuccessfulRequests'>
>;

/** Allows this many requests from one place, then asks to wait. */
export function limitRequests({ minutes, message, ...options }: Limit) {
  return rateLimit({
    ...options,
    windowMs: minutes * 60 * 1000,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) => next(new AppError(429, 'TOO_MANY_TRIES', message)),
  });
}
