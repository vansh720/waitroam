import type { Express } from 'express';
import request from 'supertest';
import { hashPassword } from '../../src/modules/auth/auth.service.js';
import { ClinicModel } from '../../src/modules/clinics/clinic.model.js';
import { DoctorModel } from '../../src/modules/doctors/doctor.model.js';
import { StaffModel } from '../../src/modules/staff/staff.model.js';

export const PASSWORD = 'correct-password';
const passwordHash = hashPassword(PASSWORD);

/** A clinic with one doctor, a receptionist, an admin and a login for the doctor. */
export async function createClinic(slug: string) {
  const clinic = await ClinicModel.create({ name: `Clinic ${slug}`, slug });
  const doctor = await DoctorModel.create({
    clinic: clinic._id,
    name: `Doctor ${slug}`,
    speciality: 'General physician',
    room: 'Room 1',
    prefix: 'A',
  });

  const base = { clinic: clinic._id, passwordHash: await passwordHash };
  const reception = await StaffModel.create({
    ...base,
    name: 'Desk',
    email: `desk@${slug}.example`,
    role: 'reception',
  });
  const admin = await StaffModel.create({
    ...base,
    name: 'Admin',
    email: `admin@${slug}.example`,
    role: 'admin',
  });
  const doctorStaff = await StaffModel.create({
    ...base,
    name: 'Doctor',
    email: `doctor@${slug}.example`,
    role: 'doctor',
    doctor: doctor._id,
  });

  return { clinic, doctor, reception, admin, doctorStaff };
}

/** A browser that stays signed in. */
export async function signedIn(app: Express, email: string) {
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ email, password: PASSWORD }).expect(200);
  return agent;
}
