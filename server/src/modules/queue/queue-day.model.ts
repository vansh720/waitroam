import { model, Schema, type Types } from 'mongoose';

const queueDaySchema = new Schema({
  doctor: { type: Schema.Types.ObjectId, ref: 'Doctor', required: true },
  day: { type: String, required: true },
  lastNumber: { type: Number, required: true, default: 0 },
  /** When the doctor is back. Missing when they are not on a break. */
  breakUntil: Date,
});

queueDaySchema.index({ doctor: 1, day: 1 }, { unique: true });
queueDaySchema.index({ breakUntil: 1 }, { sparse: true });

const QueueDayModel = model('QueueDay', queueDaySchema);

export async function findBreak(doctor: Types.ObjectId, day: string) {
  const queueDay = await QueueDayModel.findOne({ doctor, day }, { breakUntil: 1 }).lean();
  return queueDay?.breakUntil ?? null;
}

export async function startBreak(doctor: Types.ObjectId, day: string, breakUntil: Date) {
  await QueueDayModel.updateOne({ doctor, day }, { breakUntil }, { upsert: true });
}

export async function endBreak(doctor: Types.ObjectId, day: string) {
  await QueueDayModel.updateOne({ doctor, day }, { $unset: { breakUntil: 1 } });
}

/** Everyone who is on a break right now, in every clinic. */
export async function doctorsOnBreak(now = new Date()) {
  const queueDays = await QueueDayModel.find({ breakUntil: { $gt: now } }, { doctor: 1 }).lean();
  return queueDays.map(({ doctor }) => doctor.toString());
}

/** The database adds one in a single step, so two people can never get the same number. */
export async function takeNumber(doctor: Types.ObjectId, day: string) {
  const queueDay = await QueueDayModel.findOneAndUpdate(
    { doctor, day },
    { $inc: { lastNumber: 1 } },
    { upsert: true, returnDocument: 'after' },
  );
  return queueDay.lastNumber;
}
