import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Each worker is a full Node process, so a few are kinder to a laptop's memory.
    maxWorkers: 3,
    include: ['tests/**/*.test.ts'],
    env: {
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      JWT_SECRET: 'only-for-tests-only-for-tests-only-for-tests',
      // Turns notifications on. The tests replace the library that sends them.
      VAPID_PUBLIC_KEY: 'public-key-for-tests'.padEnd(87, '-'),
      VAPID_PRIVATE_KEY: 'private-key-for-tests'.padEnd(43, '-'),
    },
  },
});
