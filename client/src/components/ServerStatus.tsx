import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

type Health = { status: 'ok'; database: 'connected' };

export function ServerStatus() {
  const { isPending, isError } = useQuery({
    queryKey: ['health'],
    queryFn: () => api<Health>('/health'),
    refetchInterval: 30_000,
  });

  const [dot, text] = isPending
    ? ['bg-soon', 'Connecting to the server']
    : isError
      ? ['bg-danger', 'Server is not reachable']
      : ['bg-now', 'Server connected'];

  return (
    <p role="status" className="flex items-center gap-2 font-medium text-mute">
      <span className={`size-2.5 rounded-full ${dot}`} aria-hidden="true" />
      {text}
    </p>
  );
}
