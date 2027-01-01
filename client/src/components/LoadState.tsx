import type { UseQueryResult } from '@tanstack/react-query';
import { errorMessage } from '@/lib/api';
import { Button } from './Button';

type LoadStateProps = {
  query: Pick<UseQueryResult, 'error' | 'fetchStatus' | 'isFetching' | 'refetch'>;
  /** What is being loaded, such as "Loading the queue". */
  text: string;
};

/** Stands in for a part of the page while it has no data yet. */
export function LoadState({ query, text }: LoadStateProps) {
  if (!query.error && query.fetchStatus !== 'paused') {
    return (
      <p role="status" className="pt-8 text-lg text-mute">
        {text}
      </p>
    );
  }
  return (
    <div role="alert" className="pt-8 text-lg">
      <p className="mb-4">
        {query.error
          ? errorMessage(query.error)
          : 'You are offline. Check your internet connection, then try again.'}
      </p>
      <Button onClick={() => void query.refetch()} busy={query.isFetching}>
        Try again
      </Button>
    </div>
  );
}
