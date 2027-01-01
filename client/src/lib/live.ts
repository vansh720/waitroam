import { useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useEffect, useEffectEvent, useState } from 'react';
import { io, type Socket } from 'socket.io-client';

type ServerEvents = { 'queue-changed': (change: { doctorId: string }) => void };
type LiveSocket = Socket<ServerEvents, Record<string, never>>;
type Connection = { socket: LiveSocket; users: number };

// The host that forwards /api in production may not forward WebSockets. VITE_LIVE_URL then points
// straight to the server. The connection uses no cookies, so another address is fine.
const LIVE_URL: string = import.meta.env.VITE_LIVE_URL ?? window.location.origin;

/** One connection per clinic, shared by everything on the page that follows it. */
const connections = new Map<string, Connection>();

function connect(clinicId: string) {
  let connection = connections.get(clinicId);
  if (!connection) {
    const socket: LiveSocket = io(LIVE_URL, {
      path: '/api/live',
      query: { clinic: clinicId },
      transports: ['websocket'],
      forceNew: true,
    });
    connection = { socket, users: 0 };
    connections.set(clinicId, connection);
  }
  connection.users += 1;
  return connection.socket;
}

function release(clinicId: string) {
  const connection = connections.get(clinicId)!;
  connection.users -= 1;

  // The next page often follows the same clinic, so it gets a moment to take over.
  setTimeout(() => {
    if (connection.users > 0 || connections.get(clinicId) !== connection) return;
    connection.socket.disconnect();
    connections.delete(clinicId);
  }, 1_000);
}

type LiveOptions = {
  /** Leave it out while there is nothing to follow. */
  clinicId: string | undefined;
  /** Follow only this doctor's line. */
  doctorId?: string;
  /** What to load again after a change. */
  queryKey: QueryKey;
  /** Waits up to this long, so a full waiting room does not ask at the same instant. */
  spreadMs?: number;
};

/** Loads a query again as soon as its line changes. Returns whether the connection is up. */
export function useLive({ clinicId, doctorId, queryKey, spreadMs = 0 }: LiveOptions) {
  const queryClient = useQueryClient();
  const [isConnected, setIsConnected] = useState(false);

  const refresh = useEffectEvent(() => void queryClient.invalidateQueries({ queryKey }));

  useEffect(() => {
    if (!clinicId) return;
    const socket = connect(clinicId);
    let timer: ReturnType<typeof setTimeout> | undefined;

    const refreshSoon = () => {
      clearTimeout(timer);
      timer = setTimeout(() => refresh(), Math.random() * spreadMs);
    };
    // Changes may have been missed before the connection was up.
    const onConnect = () => {
      setIsConnected(true);
      refreshSoon();
    };
    // Asking right away shows whether the server is still there, so the page can say so.
    const onDisconnect = () => {
      setIsConnected(false);
      refreshSoon();
    };
    const onChange = (change: { doctorId: string }) => {
      if (!doctorId || change.doctorId === doctorId) refreshSoon();
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('queue-changed', onChange);
    if (socket.connected) onConnect();

    return () => {
      clearTimeout(timer);
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('queue-changed', onChange);
      release(clinicId);
      setIsConnected(false);
    };
  }, [clinicId, doctorId, spreadMs]);

  return isConnected;
}

/**
 * How often a page asks the server by itself. While it is connected this only keeps the minutes
 * moving. Without a connection, or after a request that failed, it is the only way to see a change,
 * so it has to be faster.
 */
export const pollEvery =
  (isLive: boolean, withoutLive: number) =>
  ({ state }: { state: { status: string } }) =>
    isLive && state.status !== 'error' ? 30_000 : withoutLive;
