import { EventEmitter } from 'node:events';
import type { Types } from 'mongoose';

type Changed = { clinicId: string; doctorId: string };

/**
 * Says that a line has changed, after the change is saved. The live screens and the phone
 * notifications listen, so the queue itself knows about neither.
 */
export const queueEvents = new EventEmitter<{ changed: [Changed] }>();

export function announceChange(clinicId: Types.ObjectId, doctorId: Types.ObjectId) {
  queueEvents.emit('changed', { clinicId: clinicId.toString(), doctorId: doctorId.toString() });
}
