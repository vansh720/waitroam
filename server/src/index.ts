import { createServer } from 'node:http';
import { createApp } from './app.js';
import { connectDb, disconnectDb } from './config/db.js';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { startDemo } from './modules/demo/demo.service.js';
import { startLive } from './modules/live/live.js';
import { startPush } from './modules/push/push.service.js';
import { startCleanup } from './modules/queue/cleanup.js';

async function start() {
  await connectDb();
  logger.info('Database connected');

  startCleanup();
  startDemo();
  startPush();

  const server = createServer(createApp());
  const live = startLive(server);
  server.listen(env.PORT, () => logger.info(`Server running on http://localhost:${env.PORT}`));

  const shutdown = async (signal: string) => {
    logger.info(`${signal} received, shutting down`);
    // Ends the live connections first, then waits for the requests that are still running.
    await live.close();
    await disconnectDb();
    process.exit(0);
  };

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

start().catch((error: unknown) => {
  logger.fatal(error, 'Server could not start');
  // An open database connection would keep a server running that answers nobody.
  process.exit(1);
});
