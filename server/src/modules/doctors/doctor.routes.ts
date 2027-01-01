import { Router } from 'express';
import { currentStaff, requireAuth } from '../auth/auth.middleware.js';
import { DoctorModel } from './doctor.model.js';

export const doctorRouter = Router();

/** The doctors of the signed-in person's own clinic. */
doctorRouter.get('/', requireAuth, async (req, res) => {
  const doctors = await DoctorModel.find({ clinic: currentStaff(req).clinic.id, isActive: true })
    .sort({ prefix: 1 })
    .lean();

  res.json({
    doctors: doctors.map((doctor) => ({
      id: doctor._id.toString(),
      name: doctor.name,
      speciality: doctor.speciality,
      room: doctor.room,
      prefix: doctor.prefix,
      minutesPerPatient: doctor.minutesPerPatient,
    })),
  });
});
