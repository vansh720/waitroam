import { model, Schema, type InferSchemaType, type Types } from 'mongoose';

const keysSchema = new Schema(
  {
    p256dh: { type: String, required: true },
    auth: { type: String, required: true },
  },
  { _id: false },
);

/** A phone that wants to hear about one token. */
const pushPhoneSchema = new Schema({
  token: { type: Schema.Types.ObjectId, ref: 'Token', required: true },
  doctor: { type: Schema.Types.ObjectId, ref: 'Doctor', required: true },
  /** Where the phone's push service takes messages for it, and the keys to encrypt them with. */
  endpoint: { type: String, required: true },
  keys: { type: keysSchema, required: true },
  language: { type: String, enum: ['en', 'hi'], required: true },
  /** The news this phone already has, so nothing is sent twice. */
  sent: { type: [String], required: true },
  // A token works for one day, so MongoDB removes the phone by itself after that.
  createdAt: { type: Date, default: Date.now, expires: 24 * 60 * 60 },
});

pushPhoneSchema.index({ token: 1, endpoint: 1 }, { unique: true });
pushPhoneSchema.index({ doctor: 1 });

export type PushPhone = InferSchemaType<typeof pushPhoneSchema> & { _id: Types.ObjectId };
export const PushPhoneModel = model('PushPhone', pushPhoneSchema);
