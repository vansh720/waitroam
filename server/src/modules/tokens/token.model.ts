import { randomBytes } from 'node:crypto';
import { model, Schema, type InferSchemaType } from 'mongoose';

export const TOKEN_STATUSES = ['waiting', 'serving', 'done', 'missed', 'cancelled'] as const;
export type TokenStatus = (typeof TOKEN_STATUSES)[number];

export const TOKEN_SOURCES = ['qr', 'walk_in', 'appointment'] as const;
export type TokenSource = (typeof TOKEN_SOURCES)[number];

const tokenSchema = new Schema(
  {
    /** Used in the patient's link. Random, so nobody can guess another patient's page. */
    publicId: {
      type: String,
      required: true,
      unique: true,
      default: () => randomBytes(12).toString('base64url'),
    },
    clinic: { type: Schema.Types.ObjectId, ref: 'Clinic', required: true },
    doctor: { type: Schema.Types.ObjectId, ref: 'Doctor', required: true },
    /** The clinic's local date, as in 2027-01-01. */
    day: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    number: { type: Number, required: true, min: 1 },
    /** Place in line. Starts as the number and changes when a missed patient is put back. */
    order: { type: Number, required: true },
    priority: { type: Boolean, required: true, default: false },
    status: { type: String, enum: TOKEN_STATUSES, required: true, default: 'waiting' },
    source: { type: String, enum: TOKEN_SOURCES, required: true },
    patientName: { type: String, trim: true, maxlength: 80 },
    phone: { type: String, trim: true, maxlength: 20 },
    calledAt: Date,
    finishedAt: Date,
  },
  { timestamps: true },
);

// A number is given out once per doctor per day, even if two people ask at the same moment.
tokenSchema.index({ doctor: 1, day: 1, number: 1 }, { unique: true });

// Reads the line in order: priority first, then place.
tokenSchema.index({ doctor: 1, day: 1, status: 1, priority: -1, order: 1 });

// A doctor sees one patient at a time.
tokenSchema.index(
  { doctor: 1, day: 1 },
  { unique: true, partialFilterExpression: { status: 'serving' }, name: 'one_serving_per_doctor' },
);

export type Token = InferSchemaType<typeof tokenSchema>;
export const TokenModel = model('Token', tokenSchema);
