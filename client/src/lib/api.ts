import { watchSlow } from '@/lib/slow';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    /** One message per invalid form field. */
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** What to tell staff. Patients get the message in their own language, see i18n. */
export const errorMessage = (error: unknown) =>
  error instanceof ApiError
    ? error.message
    : "We can't reach the server. Check your internet connection.";

type ErrorBody = {
  error?: { code?: string; message?: string; fields?: Record<string, string> };
};

/**
 * Calls the server and returns its JSON. Throws ApiError for any non-2xx response.
 * The path stays on our own address: Vite forwards /api in development and the host does it in
 * production. That keeps the login cookie first-party, which Safari requires.
 */
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await watchSlow(
    fetch(`/api${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
    }),
  );

  // A proxy or host can answer with HTML, so the body may not be JSON.
  const body: unknown = await res.json().catch(() => null);

  // Only 204 has no body. Without one, the answer came from a host whose server is not up yet.
  if (!res.ok || (body === null && res.status !== 204)) {
    const error = (body as ErrorBody | null)?.error;
    throw new ApiError(
      res.status,
      error?.code ?? 'UNKNOWN',
      error?.message ?? 'Something went wrong. Please try again.',
      error?.fields,
    );
  }

  return body as T;
}

/** Splits an error into the texts for single fields and one for the whole form. */
export function formErrors(error: Error | null) {
  const fields: Record<string, string> = error instanceof ApiError ? error.fields : {};
  const hasFields = Object.keys(fields).length > 0;
  return { fields, message: error && !hasFields ? errorMessage(error) : null };
}
