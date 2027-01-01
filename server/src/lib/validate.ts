import { z } from 'zod';
import { AppError } from './app-error.js';

/** Checks input against a schema. Throws a 400 that names each invalid field. */
export function validate<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;

  const fields: Record<string, string> = {};
  for (const issue of result.error.issues) {
    fields[issue.path.join('.') || 'body'] ??= issue.message;
  }
  throw new AppError(400, 'VALIDATION_ERROR', 'Please check the details and try again.', fields);
}
