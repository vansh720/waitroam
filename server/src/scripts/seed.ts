/** Adds a demo clinic to try the app with on your own computer. Safe to run again. */
import { connectDb, disconnectDb } from '../config/db.js';
import { env } from '../config/env.js';
import { logger } from '../lib/logger.js';
import { saveDemoClinic } from '../modules/demo/demo.service.js';

async function seed() {
  if (env.NODE_ENV === 'production') {
    throw new Error(
      'The demo admin has a public password. Set DEMO_PASSWORD on the server instead.',
    );
  }
  await connectDb();
  await saveDemoClinic({ password: 'waitroam-demo', withAdmin: true });
  logger.info('Demo clinic is ready. Sign in with desk@aarogya.example');
}

seed()
  .catch((error: unknown) => {
    logger.fatal(error, 'Could not add the demo clinic');
    process.exitCode = 1;
  })
  .finally(disconnectDb);
