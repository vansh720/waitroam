import { model, Schema, type InferSchemaType } from 'mongoose';

const clinicSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    /** Used in the QR link: /c/aarogya-clinic */
    slug: { type: String, required: true, unique: true, lowercase: true, match: /^[a-z0-9-]+$/ },
    /** Opens in a map, so patients can find their way back. */
    address: { type: String, trim: true, maxlength: 200 },
    /** Token numbers restart at midnight in this time zone. */
    timezone: { type: String, required: true, default: 'Asia/Kolkata' },
  },
  { timestamps: true },
);

export type Clinic = InferSchemaType<typeof clinicSchema>;
export const ClinicModel = model('Clinic', clinicSchema);
