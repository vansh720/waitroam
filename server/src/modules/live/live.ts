/**
 * Tells every open screen that a line has changed. The message says only which doctor's line it
 * was. Each screen then asks the API, which decides what that person may see, so this connection
 * needs no login and never carries a patient's details.
 */
import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { queueEvents } from '../queue/queue-events.js';

type ServerEvents = { 'queue-changed': (change: { doctorId: string }) => void };
/** Screens only listen. */
type ClientEvents = Record<string, never>;

const roomFor = (clinicId: string) => `clinic:${clinicId}`;

export function startLive(server: HttpServer) {
  const io = new Server<ClientEvents, ServerEvents>(server, {
    path: '/api/live',
    serveClient: false,
    // Screens refresh on a timer when this is blocked, so the older HTTP transport is not needed.
    transports: ['websocket'],
    // Notices a lost connection within 25 seconds.
    pingInterval: 15_000,
    pingTimeout: 10_000,
    maxHttpBufferSize: 1_000,
  });

  io.on('connection', (socket) => {
    void socket.join(roomFor(String(socket.handshake.query.clinic)));
  });

  queueEvents.on('changed', ({ clinicId, doctorId }) => {
    io.to(roomFor(clinicId)).emit('queue-changed', { doctorId });
  });

  return io;
}
