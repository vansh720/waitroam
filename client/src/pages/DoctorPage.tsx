import { useStaff } from '@/app/StaffLayout';
import { ErrorNote } from '@/components/ErrorNote';
import { BreakButton } from '@/features/queue/doctor/BreakButton';
import { CurrentPatient } from '@/features/queue/doctor/CurrentPatient';
import { UpNext } from '@/features/queue/doctor/UpNext';
import { LiveQueues } from '@/features/queue/LiveQueues';
import { useQueueAction, type Queue } from '@/features/queue/queues';
import { errorMessage } from '@/lib/api';

/** A doctor's own line, made to be read at a glance from across the desk. */
export function DoctorPage() {
  const { timezone } = useStaff().clinic;

  return (
    <main className="px-4 pb-5 sm:px-8">
      <LiveQueues timezone={timezone}>
        {([queue], asOf) =>
          queue ? (
            <DoctorQueue queue={queue} asOf={asOf} timezone={timezone} />
          ) : (
            <p className="pt-8 text-lg">
              This account is not linked to a doctor yet. Please ask the clinic's admin.
            </p>
          )
        }
      </LiveQueues>
    </main>
  );
}

function DoctorQueue({ queue, asOf, timezone }: { queue: Queue; asOf: number; timezone: string }) {
  const action = useQueueAction();
  const shared = { queue, timezone, busy: action.isPending, onAction: action.mutate };

  return (
    <>
      <div className="flex min-h-14 items-center justify-between gap-4">
        <div className="min-w-0 sm:flex sm:items-baseline sm:gap-4">
          <h1 className="truncate text-2xl font-bold tracking-tight">{queue.doctor.room}</h1>
          <p className="text-mute">
            <strong className="text-ink">{queue.seen}</strong> seen today
          </p>
        </div>
        <BreakButton {...shared} />
      </div>

      {action.isError && (
        <div className="mt-3">
          <ErrorNote>{errorMessage(action.error)}</ErrorNote>
        </div>
      )}

      <div className="mt-3 grid gap-5 lg:grid-cols-[1.85fr_1fr]">
        <CurrentPatient {...shared} asOf={asOf} />
        <UpNext {...shared} />
      </div>
    </>
  );
}
