import type { Types } from 'mongoose';
import type { Clinic } from './clinic.model.js';

/** What everyone may know about a clinic. */
export const clinicView = (clinic: Clinic & { _id: Types.ObjectId }) => ({
  id: clinic._id.toString(),
  name: clinic.name,
  slug: clinic.slug,
  timezone: clinic.timezone,
  address: clinic.address || null,
});
