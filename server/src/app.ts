import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { errorHandler, notFound } from './middleware/error-handler.js';
import { throughWebsite } from './middleware/through-website.js';
import { healthRouter } from './modules/health/health.routes.js';
import { apiRouter } from './routes.js';

/** Builds the app without starting it, so tests can use it directly. */
export function createApp() {
  const app = express();

  // The first address in the header is the visitor's. `throughWebsite` makes sure that it is true.
  if (env.ORIGIN_SECRET) app.set('trust proxy', () => true);

  app.use(helmet());
  app.use(express.json({ limit: '50kb' }));
  app.use(cookieParser());
  app.use(pinoHttp({ logger, autoLogging: { ignore: (req) => req.url === '/api/health' } }));

  app.use('/api', (_req, res, next) => {
    // Answers differ from person to person, so nothing on the way may keep a copy.
    res.set('Cache-Control', 'private, no-cache');
    next();
  });
  // The server's host checks this one itself.
  app.use('/api/health', healthRouter);
  app.use('/api', throughWebsite, apiRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
