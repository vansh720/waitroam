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
    },
  },
});
