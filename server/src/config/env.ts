import { z } from 'zod';

const commaList = (value: string) =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

/** Empty, or a key of exactly this many characters. They are easy to swap or to copy in part. */
const pushKey = (length: number) =>
  z
    .string()
    .trim()
    .default('')
    .refine((key) => key === '' || key.length === length, {
      error: ({ input }) =>
        `Should have ${length} characters and has ${String(input).length}. Are the two VAPID keys swapped?`,
    });

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(4000),
    MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27017'),
    DB_NAME: z.string().min(1).default('waitroam'),
    DNS_SERVERS: z.string().default('').transform(commaList),
    JWT_SECRET: z.string().min(32, 'Use at least 32 random characters'),
    ORIGIN_SECRET: z.string().default(''),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'silent']).default('info'),
    VAPID_PUBLIC_KEY: pushKey(87),
    VAPID_PRIVATE_KEY: pushKey(43),
    VAPID_SUBJECT: z.string().default('mailto:hello@waitroam.example'),
    DEMO_PASSWORD: z.string().default(''),
  })
  .refine((env) => Boolean(env.VAPID_PUBLIC_KEY) === Boolean(env.VAPID_PRIVATE_KEY), {
    path: ['VAPID_PRIVATE_KEY'],
    message: 'Set both VAPID keys, or leave both empty to turn notifications off',
  })
  .refine((env) => env.NODE_ENV !== 'production' || env.ORIGIN_SECRET.length >= 32, {
    path: ['ORIGIN_SECRET'],
    message: 'Needed in production, at least 32 random characters. The website sends it too',
  });

const result = envSchema.safeParse(process.env);

if (!result.success) {
  // The logger needs a valid env, so this one message goes straight to the console.
  console.error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  process.exit(1);
}

export const env = result.data;
