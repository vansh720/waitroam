import { env } from '../../config/env.js';
import { everyHour } from '../../lib/every-hour.js';
import { hashPassword } from '../auth/auth.service.js';
import { ClinicModel } from '../clinics/clinic.model.js';
import { DoctorModel } from '../doctors/doctor.model.js';
import { StaffModel, type StaffRole } from '../staff/staff.model.js';
import { addDemoHistory } from './demo-history.js';

const upsert = { upsert: true, returnDocument: 'after', runValidators: true } as const;

const doctors = [
  {
    prefix: 'A',
    name: 'Dr. Neha Rao',
    speciality: 'General physician',
    room: 'Room 1',
    minutesPerPatient: 6,
    email: 'neha@aarogya.example',
  },
  {
    prefix: 'B',
    name: 'Dr. Imran Qureshi',
    speciality: 'Skin specialist',
    room: 'Room 2',
    minutesPerPatient: 8,
    email: 'imran@aarogya.example',
  },
];

type DemoClinic = { password: string; withAdmin: boolean };

/** Adds the demo clinic, or puts it back as it was. It never deletes anything. */
export async function saveDemoClinic({ password, withAdmin }: DemoClinic) {
  const passwordHash = await hashPassword(password);
  const clinic = await ClinicModel.findOneAndUpdate(
    { slug: 'aarogya-clinic' },
    { name: 'Aarogya Clinic', address: 'MI Road, Jaipur, Rajasthan' },
    upsert,
  );

  const saveStaff = (email: string, name: string, role: StaffRole, doctor?: unknown) =>
    StaffModel.findOneAndUpdate(
      { email },
      { clinic: clinic._id, name, role, passwordHash, ...(doctor ? { doctor } : {}) },
      upsert,
    );

  await saveStaff('desk@aarogya.example', 'Pooja Sen', 'reception');
  if (withAdmin) await saveStaff('admin@aarogya.example', 'Anita Kapoor', 'admin');

  const saved = [];
  for (const { email, prefix, ...details } of doctors) {
    const doctor = await DoctorModel.findOneAndUpdate(
      { clinic: clinic._id, prefix },
      details,
      upsert,
    );
    await saveStaff(email, details.name, 'doctor', doctor._id);
    saved.push(doctor);
  }
  await addDemoHistory(clinic, saved);
}

/**
 * Keeps a demo clinic on the public site. Its password is known to everyone, so one visitor can
 * change it and lock out the next. Saving the clinic again repairs that, and adds the visits of
 * yesterday. It has no admin, who could do more harm.
 */
export function startDemo() {
  const password = env.DEMO_PASSWORD;
  if (!password) return;
  everyHour(() => saveDemoClinic({ password, withAdmin: false }), 'Could not save the demo clinic');
}
