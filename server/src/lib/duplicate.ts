import { mongo } from 'mongoose';

/** A unique index refused a second one. */
export const isDuplicate = (error: unknown) =>
  error instanceof mongo.MongoServerError && error.code === 11000;
