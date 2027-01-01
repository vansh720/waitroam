import { Types } from 'mongoose';
import type { z } from 'zod';
import { addDoctor } from '../doctors/doctor.service.js';
import { StaffModel } from '../staff/staff.model.js';
import { addStaff } from '../staff/staff.service.js';
import { ClinicModel } from './clinic.model.js';
import type { newClinicSchema } from './clinic.schema.js';

/** Creates a clinic with its first doctor and an admin. Returns the admin. */
export async function setUpClinic({ clinic, doctor, admin }: z.infer<typeof newClinicSchema>) {
  const _id = new Types.ObjectId();

  // The login comes first, because a used email is the one thing that is likely to be refused.
  const staff = await addStaff({ ...admin, clinic: _id, role: 'admin' }, 'admin.email');
  try {
    await ClinicModel.create({ ...clinic, _id, slug: await freeSlug(clinic.name) });
    await addDoctor(_id, doctor);
  } catch (error) {
    // Without this, the email would stay taken by a clinic that does not exist.
    await Promise.all([StaffModel.deleteOne({ _id: staff._id }), ClinicModel.deleteOne({ _id })]);
    throw error;
  }
  return staff;
}

/** "Café Santé" becomes cafe-sante, and a second one cafe-sante-2. */
async function freeSlug(name: string) {
  const base =
    name
      .normalize('NFKD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 40)
      .replace(/^-|-$/g, '') || 'clinic';

  const taken = await ClinicModel.distinct('slug', { slug: new RegExp(`^${base}(-\\d+)?$`) });
  let slug = base;
  for (let count = 2; taken.includes(slug); count++) slug = `${base}-${count}`;
  return slug;
}
