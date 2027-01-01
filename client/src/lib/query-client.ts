import { QueryCache, QueryClient } from '@tanstack/react-query';
import { ApiError } from '@/lib/api';

export const SESSION_KEY = ['session'];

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
  },
});
