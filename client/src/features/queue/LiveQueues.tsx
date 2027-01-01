import type { ReactNode } from 'react';
import { LoadState } from '@/components/LoadState';
import { OfflineNotice } from '@/components/OfflineNotice';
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

  if (!query.data) return <LoadState query={query} text="Loading the queue" />;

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
