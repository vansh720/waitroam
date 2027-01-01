import { z } from 'zod';

const commaList = (value: string) =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27017'),
  DB_NAME: z.string().min(1).default('waitroam'),
  DNS_SERVERS: z.string().default('').transform(commaList),
  JWT_SECRET: z.string().min(32, 'Use at least 32 random characters'),
  CLIENT_ORIGINS: z.string().default('http://localhost:5173').transform(commaList),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'silent']).default('info'),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  // The logger needs a valid env, so this one message goes straight to the console.
  console.error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  process.exit(1);
}

export const env = result.data;
