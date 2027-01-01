import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { afterAll, beforeAll } from 'vitest';

const host = process.env.TEST_MONGODB_HOST ?? 'mongodb://127.0.0.1:27017';

/** Gives a test file its own empty database and removes it at the end. */
export function useTestDb() {
  const dbName = `waitroam_test_${randomUUID().slice(0, 8)}`;

  beforeAll(async () => {
    await mongoose.connect(host, { dbName, serverSelectionTimeoutMS: 5000 });
    // Unique indexes have to exist before a test relies on them.
    await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
}
