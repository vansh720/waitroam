import { model, Schema, type Types } from 'mongoose';

const queueDaySchema = new Schema({
  doctor: { type: Schema.Types.ObjectId, ref: 'Doctor', required: true },
  day: { type: String, required: true },
  lastNumber: { type: Number, required: true, default: 0 },
});

queueDaySchema.index({ doctor: 1, day: 1 }, { unique: true });

const QueueDayModel = model('QueueDay', queueDaySchema);

/** The database adds one in a single step, so two people can never get the same number. */
export async function takeNumber(doctor: Types.ObjectId, day: string) {
  const queueDay = await QueueDayModel.findOneAndUpdate(
    { doctor, day },
    { $inc: { lastNumber: 1 } },
    { upsert: true, returnDocument: 'after' },
  );
  return queueDay.lastNumber;
}
