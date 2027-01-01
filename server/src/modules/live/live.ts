/**
 * Tells every open screen that a line has changed. The message says only which doctor's line it
 * was. Each screen then asks the API, which decides what that person may see, so this connection
 * needs no login and never carries a patient's details.
 */
import type { Server as HttpServer } from 'node:http';
import type { Types } from 'mongoose';
import { Server } from 'socket.io';

type ServerEvents = { 'queue-changed': (change: { doctorId: string }) => void };
/** Screens only listen. */
type ClientEvents = Record<string, never>;

let io: Server<ClientEvents, ServerEvents> | null = null;

const roomFor = (clinicId: string) => `clinic:${clinicId}`;

export function startLive(server: HttpServer) {
  io = new Server<ClientEvents, ServerEvents>(server, {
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

  return io;
}

/** Call this after the change is saved. Does nothing when no screen can be connected. */
export function announceChange(clinicId: Types.ObjectId, doctorId: Types.ObjectId) {
  io?.to(roomFor(clinicId.toString())).emit('queue-changed', { doctorId: doctorId.toString() });
}
