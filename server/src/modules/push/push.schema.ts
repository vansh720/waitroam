import { z } from 'zod';

/**
 * The push services of Chrome, Firefox, Safari and Edge. The server sends requests to the address
 * it is given, so any other host is refused.
 */
const PUSH_HOSTS =
  /(^|\.)(googleapis\.com|google\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;

function isPushService(value: string) {
  const url = URL.canParse(value) ? new URL(value) : null;
  return url?.protocol === 'https:' && !url.port && !url.username && PUSH_HOSTS.test(url.hostname);
}

const key = (length: number) => z.string().regex(new RegExp(`^[\\w-]{${length}}={0,2}$`));

/** What the browser's `PushSubscription.toJSON()` gives, and the language to write in. */
export const pushPhoneSchema = z.object({
  language: z.enum(['en', 'hi']),
  subscription: z.object({
    endpoint: z.string().max(1_000).refine(isPushService, 'This is not a push service'),
    keys: z.object({ p256dh: key(87), auth: key(22) }),
  }),
});
