import { Tv } from 'lucide-react';
import { useState } from 'react';
import { useStaff } from '@/app/StaffLayout';
import { DayStats } from '@/features/queue/DayStats';
import { LiveQueues } from '@/features/queue/LiveQueues';
import { QueueCard } from '@/features/queue/QueueCard';
import type { Doctor, WaitingToken } from '@/features/queue/queues';
import { TokenSlip } from '@/features/queue/TokenSlip';
import { WalkInForm } from '@/features/queue/WalkInForm';
import { formatDay } from '@/lib/format';

/** The reception desk: every doctor's line today, and a form for patients at the counter. */
export function QueuePage() {
  const { clinic } = useStaff();
  const { timezone } = clinic;
  const [slip, setSlip] = useState<{ token: WaitingToken; doctor: Doctor } | null>(null);

  return (
    <main className="px-4 pt-2 pb-8 sm:px-8">
      <LiveQueues clinic={clinic}>
        {(queues, asOf) => (
          <>
            <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-4 not-first:mt-5">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <h1 className="text-3xl font-bold tracking-tight">{formatDay(asOf, timezone)}</h1>
                <a
                  href={`/tv/${clinic.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl font-semibold text-wait-ink hover:underline"
                >
                  <Tv className="size-5" aria-hidden="true" />
                  Waiting room TV
                </a>
              </div>
              <DayStats queues={queues} />
            </div>

            {queues.length === 0 ? (
              <p className="mt-5 text-lg text-mute">
                No doctor is taking patients. An admin can change that in Settings.
              </p>
            ) : (
              <>
                <a
                  href="#walk-in"
                  className="mt-5 flex min-h-12 items-center justify-center rounded-xl bg-wait px-5 pt-0.5 text-lg font-semibold text-white lg:hidden"
                >
                  Add a walk-in
                </a>
                <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1fr_18rem] xl:grid-cols-[1fr_20.5rem]">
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
                  <WalkInForm
                    queues={queues}
                    timezone={timezone}
                    onAdded={(token, doctor) => setSlip({ token, doctor })}
                  />
                </div>
              </>
            )}
          </>
        )}
      </LiveQueues>

      {slip && <TokenSlip {...slip} clinic={clinic} onClose={() => setSlip(null)} />}
    </main>
  );
}
