import { Link, Navigate, Outlet, useOutletContext } from 'react-router';
import { Button } from '@/components/Button';
import { Logo } from '@/components/Logo';
import { PageMessage } from '@/components/PageMessage';
import { Account } from '@/features/auth/Account';
import { useSession, type Staff } from '@/features/auth/session';
import { StaffNav } from './StaffNav';

/** Wraps every staff page: only signed-in people get through. */
export function StaffLayout() {
  const session = useSession();

  if (session.isPending && session.fetchStatus !== 'paused') {
    return (
      <p role="status" className="grid min-h-dvh place-items-center text-lg text-mute">
        Opening your clinic
      </p>
    );
  }

  if (session.data === undefined) {
    return (
      <PageMessage
        title="We can't reach the server"
        text="Check your internet connection, then try again."
      >
        <Button onClick={() => void session.refetch()} busy={session.isFetching}>
          Try again
        </Button>
      </PageMessage>
    );
  }

  if (!session.data) return <Navigate to="/login" replace />;

  return (
    <div className="min-h-dvh">
      <header className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-8 lg:grid-cols-[1fr_auto_1fr]">
        <Link to="/staff" className="justify-self-start rounded-lg">
          <Logo className="text-wait" />
        </Link>
        <div className="justify-self-end lg:col-start-3">
          <Account staff={session.data} />
        </div>
        {session.data.role !== 'doctor' && (
          <div className="col-span-2 lg:col-span-1 lg:col-start-2 lg:row-start-1">
            <StaffNav isAdmin={session.data.role === 'admin'} />
          </div>
        )}
      </header>
      <Outlet context={session.data} />
    </div>
  );
}

/** The signed-in person, for pages inside StaffLayout. */
export function useStaff() {
  return useOutletContext<Staff>();
}
