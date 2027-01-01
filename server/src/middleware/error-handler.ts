import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError } from '../lib/app-error.js';
import { logger } from '../lib/logger.js';

export const notFound: RequestHandler = (req) => {
  throw new AppError(404, 'NOT_FOUND', `No route for ${req.method} ${req.path}`);
};

/** Body parsing errors from Express carry a 4xx status and `expose: true`. */
function isClientError(error: unknown): error is Error & { status: number } {
  return error instanceof Error && 'expose' in error && error.expose === true && 'status' in error;
}

// Express recognises an error handler by its four arguments, so `_next` has to stay.
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof AppError) {
    const { status, code, message, fields } = error;
    res.status(status).json({ error: { code, message, fields } });
    return;
  }

  if (isClientError(error)) {
    res.status(error.status).json({ error: { code: 'BAD_REQUEST', message: error.message } });
    return;
  }

  logger.error(error, 'Unhandled error');
  res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Please try again.' },
  });
};
