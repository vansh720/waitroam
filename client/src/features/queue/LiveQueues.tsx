import type { ReactNode } from 'react';
import { Button } from '@/components/Button';
import { OfflineNotice } from '@/components/OfflineNotice';
import { errorMessage } from '@/lib/api';
import { formatTime } from '@/lib/format';
import { staleSince } from '@/lib/query-client';
import { useQueues, type Queue } from './queues';

type LiveQueuesProps = {
  clinic: { id: string; timezone: string };
  /** `asOf` is when the lines were loaded. */
  children: (queues: Queue[], asOf: number) => ReactNode;
};

/** Loads today's lines, keeps them fresh, and says so when it cannot. */
export function LiveQueues({ clinic, children }: LiveQueuesProps) {
  const query = useQueues(clinic.id);

  if (!query.data) {
    return query.isError ? (
      <div role="alert" className="pt-8 text-lg">
        <p className="mb-4">{errorMessage(query.error)}</p>
        <Button onClick={() => void query.refetch()} busy={query.isFetching}>
          Try again
        </Button>
      </div>
    ) : (
      <p role="status" className="pt-8 text-lg text-mute">
        Loading the queue
      </p>
    );
  }

  const lostAt = staleSince(query);
  return (
    <>
      {lostAt !== null && (
        <OfflineNotice
          title="Not connected"
          text={`This is the queue from ${formatTime(lostAt, clinic.timezone)}. It will update once you are back online.`}
        />
      )}
      {children(query.data, query.dataUpdatedAt)}
    </>
  );
}
