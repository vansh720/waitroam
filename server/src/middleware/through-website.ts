import { createHash, timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from 'express';
import { env } from '../config/env.js';
import { AppError } from '../lib/app-error.js';

const hash = (text: string) => createHash('sha256').update(text).digest();

/**
 * In production the website's host forwards /api to this server. It writes the visitor's address in
 * a header and adds a secret that only the two of them know. A request without the secret came here
 * directly and could claim any address, which would make the rate limits useless, so it is refused.
 */
export const throughWebsite: RequestHandler = (req, _res, next) => {
  const secret = req.get('x-origin-secret') ?? '';
  if (env.ORIGIN_SECRET && !timingSafeEqual(hash(secret), hash(env.ORIGIN_SECRET))) {
    throw new AppError(403, 'WRONG_ADDRESS', 'Please use the website.');
  }
  next();
};
