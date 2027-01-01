import type { QueueToken } from './queues';

/** How a patient got their token. */
export const SOURCES: Record<QueueToken['source'], { label: string; tone: 'plain' | 'blue' }> = {
  qr: { label: 'Scanned QR', tone: 'blue' },
  walk_in: { label: 'Walk-in', tone: 'plain' },
  appointment: { label: 'Appointment', tone: 'plain' },
};
