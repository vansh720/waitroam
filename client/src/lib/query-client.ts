import { onlineManager, QueryCache, QueryClient, type UseQueryResult } from '@tanstack/react-query';
import { ApiError } from '@/lib/api';

export const SESSION_KEY = ['session'];

// Without this it believes in a connection until the first change, also in an app opened offline.
onlineManager.setOnline(navigator.onLine);

const isSignedOut = (error: unknown) => error instanceof ApiError && error.status === 401;

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    // The session ended while the app was open. Clearing it sends the person to the login page.
    onError: (error) => {
      if (isSignedOut(error)) queryClient.setQueryData(SESSION_KEY, null);
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 10_000,
      // Trying again only helps when the server or the network had a problem.
      retry: (count, error) =>
        count < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
    // By default a change made offline waits and runs later, when it may no longer be wanted.
    mutations: { networkMode: 'always' },
  },
});

/** When the screen lost contact with the server, or null while it is up to date. */
export function staleSince(
  query: Pick<UseQueryResult, 'isRefetchError' | 'fetchStatus' | 'dataUpdatedAt'>,
) {
  return query.isRefetchError || query.fetchStatus === 'paused' ? query.dataUpdatedAt : null;
}
