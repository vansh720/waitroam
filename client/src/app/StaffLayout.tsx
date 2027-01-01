import { LogOut } from 'lucide-react';
import { Navigate, Outlet, useOutletContext } from 'react-router';
import { Button } from '@/components/Button';
import { Logo } from '@/components/Logo';
import { PageMessage } from '@/components/PageMessage';
import { useLogout, useSession, type Staff } from '@/features/auth/session';

/** Wraps every staff page: only signed-in people get through. */
export function StaffLayout() {
  const session = useSession();
  const logout = useLogout();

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
      <header className="flex items-center justify-between gap-4 px-4 py-4 sm:px-8">
        <Logo className="text-wait" />
        <div className="flex items-center gap-4">
          <div className="hidden text-right leading-tight sm:block">
            <p className="font-semibold">{session.data.name}</p>
            <p className="text-mute">{session.data.clinic.name}</p>
          </div>
          <Button variant="outline" onClick={() => logout.mutate()} busy={logout.isPending}>
            <LogOut className="size-5" aria-hidden="true" />
            Sign out
          </Button>
        </div>
      </header>
      <Outlet context={session.data} />
    </div>
  );
}

/** The signed-in person, for pages inside StaffLayout. */
export function useStaff() {
  return useOutletContext<Staff>();
}
