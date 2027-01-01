import { model, Schema, type InferSchemaType } from 'mongoose';

const doctorSchema = new Schema(
  {
    clinic: { type: Schema.Types.ObjectId, ref: 'Clinic', required: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    speciality: { type: String, required: true, trim: true, maxlength: 80 },
    room: { type: String, required: true, trim: true, maxlength: 20 },
    /** The letter in front of this doctor's tokens, as in A-27. */
    prefix: { type: String, required: true, uppercase: true, match: /^[A-Z]$/ },
    /** Used for wait times until there are enough real visits to measure. */
    minutesPerPatient: { type: Number, required: true, default: 8, min: 1, max: 120 },
    isActive: { type: Boolean, required: true, default: true },
  },
  { timestamps: true },
);

// Two doctors in one clinic can never hand out the same token.
doctorSchema.index({ clinic: 1, prefix: 1 }, { unique: true });

export type Doctor = InferSchemaType<typeof doctorSchema>;
export const DoctorModel = model('Doctor', doctorSchema);
