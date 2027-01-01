import { model, Schema, type InferSchemaType } from 'mongoose';

export const STAFF_ROLES = ['admin', 'reception', 'doctor'] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

const staffSchema = new Schema(
  {
    clinic: { type: Schema.Types.ObjectId, ref: 'Clinic', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    /** Left out of every query unless it is asked for by name. */
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: STAFF_ROLES, required: true },
    /** Links a doctor's login to their queue. */
    doctor: {
      type: Schema.Types.ObjectId,
      ref: 'Doctor',
      required: function (this: { role?: string | null }) {
        return this.role === 'doctor';
      },
    },
    isActive: { type: Boolean, required: true, default: true },
    /** Goes up with every new password, which ends the sessions that were started before. */
    sessionVersion: { type: Number, required: true, default: 0 },
  },
  { timestamps: true },
);

export type Staff = InferSchemaType<typeof staffSchema>;
export const StaffModel = model('Staff', staffSchema, 'staff');
