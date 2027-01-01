import { useState } from 'react';
import { useStaff } from '@/app/StaffLayout';
import { Button } from '@/components/Button';
import { OfflineNotice } from '@/components/OfflineNotice';
import { DayStats } from '@/features/queue/DayStats';
import { QueueCard } from '@/features/queue/QueueCard';
import { useQueues, type Doctor, type WaitingToken } from '@/features/queue/queues';
import { TokenSlip } from '@/features/queue/TokenSlip';
import { WalkInForm } from '@/features/queue/WalkInForm';
import { errorMessage } from '@/lib/api';
import { formatDay, formatTime } from '@/lib/format';
import { staleSince } from '@/lib/query-client';

/** Today's lines. The desk sees every doctor and can add patients, a doctor sees their own. */
export function QueuePage() {
  const { clinic, role } = useStaff();
  const { timezone } = clinic;
  const query = useQueues();
  const [slip, setSlip] = useState<{ token: WaitingToken; doctor: Doctor } | null>(null);

  if (!query.data) {
    return (
      <main className="px-4 pt-10 text-lg sm:px-8">
        {query.isError ? (
          <div role="alert">
            <p className="mb-4">{errorMessage(query.error)}</p>
            <Button onClick={() => void query.refetch()} busy={query.isFetching}>
              Try again
            </Button>
          </div>
        ) : (
          <p role="status" className="text-mute">
            Loading the queue
          </p>
        )}
      </main>
    );
  }

  const queues = query.data;
  const lostAt = staleSince(query);
  const canAdd = role !== 'doctor' && queues.length > 0;

  return (
    <main className="px-4 pt-2 pb-8 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-4">
        <h1 className="text-3xl font-bold tracking-tight">
          {formatDay(query.dataUpdatedAt, timezone)}
        </h1>
        <DayStats queues={queues} />
      </div>

      {lostAt !== null && (
        <OfflineNotice
          title="Not connected"
          text={`This is the queue from ${formatTime(lostAt, timezone)}. It will update once you are back online.`}
        />
      )}

      {canAdd && (
        <a
          href="#walk-in"
          className="mt-5 flex min-h-12 items-center justify-center rounded-xl bg-wait px-5 pt-0.5 text-lg font-semibold text-white lg:hidden"
        >
          Add a walk-in
        </a>
      )}

      <div
        className={`mt-5 grid items-start gap-5 ${canAdd ? 'lg:grid-cols-[1fr_18rem] xl:grid-cols-[1fr_20.5rem]' : ''}`}
      >
        {queues.length === 0 && (
          <p className="text-lg text-mute">No doctors have been added yet.</p>
        )}
        <div className="grid gap-5 md:grid-cols-[repeat(auto-fit,minmax(18.5rem,1fr))]">
          {queues.map((queue) => (
            <QueueCard
              key={queue.doctor.id}
              queue={queue}
              timezone={timezone}
              onShowSlip={(token) => setSlip({ token, doctor: queue.doctor })}
            />
          ))}
        </div>
        {canAdd && (
          <WalkInForm
            queues={queues}
            timezone={timezone}
            onAdded={(token, doctor) => setSlip({ token, doctor })}
          />
        )}
      </div>

      {slip && <TokenSlip {...slip} clinic={clinic} onClose={() => setSlip(null)} />}
    </main>
  );
}
