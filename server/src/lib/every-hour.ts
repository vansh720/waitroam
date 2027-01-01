import { logger } from './logger.js';

const HOUR = 60 * 60 * 1000;

/** Runs a job now and every hour. The jobs may run twice without harm, so no job queue is needed. */
export function everyHour(job: () => Promise<unknown>, failure: string) {
  const run = () => job().catch((error: unknown) => logger.error(error, failure));
  void run();
  setInterval(run, HOUR).unref();
}
