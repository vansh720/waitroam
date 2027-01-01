import { createServer } from 'node:http';
import { createApp } from './app.js';
import { connectDb, disconnectDb } from './config/db.js';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { startCleanup } from './modules/queue/cleanup.js';

async function start() {
  await connectDb();
  logger.info('Database connected');

  startCleanup();

  const server = createServer(createApp());
  server.listen(env.PORT, () => logger.info(`Server running on http://localhost:${env.PORT}`));

  const shutdown = (signal: string) => {
    logger.info(`${signal} received, shutting down`);
    server.close(async () => {
      await disconnectDb();
      process.exit(0);
    });
  };

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

start().catch((error: unknown) => {
  logger.fatal(error, 'Server could not start');
  process.exitCode = 1;
});
