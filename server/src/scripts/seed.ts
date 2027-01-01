/** Adds a demo clinic to try the app with. Safe to run again: it updates, never deletes. */
import { connectDb, disconnectDb } from '../config/db.js';
import { env } from '../config/env.js';
import { logger } from '../lib/logger.js';
import { hashPassword } from '../modules/auth/auth.service.js';
import { ClinicModel } from '../modules/clinics/clinic.model.js';
import { DoctorModel } from '../modules/doctors/doctor.model.js';
import { StaffModel, type StaffRole } from '../modules/staff/staff.model.js';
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

async function seed() {
  const password = process.env.SEED_PASSWORD;
  if (env.NODE_ENV === 'production' && !password) {
    throw new Error('Set SEED_PASSWORD before seeding a production database.');
  }
  const passwordHash = await hashPassword(password ?? 'waitroam-demo');

  await connectDb();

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

  await saveStaff('admin@aarogya.example', 'Anita Kapoor', 'admin');
  await saveStaff('desk@aarogya.example', 'Pooja Sen', 'reception');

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

  logger.info('Demo clinic is ready. Sign in with desk@aarogya.example');
}

seed()
  .catch((error: unknown) => {
    logger.fatal(error, 'Could not add the demo clinic');
    process.exitCode = 1;
  })
  .finally(disconnectDb);
