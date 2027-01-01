import { Router } from 'express';
import { Types } from 'mongoose';
import { AppError } from '../../lib/app-error.js';
import { objectId } from '../../lib/fields.js';
import { validate } from '../../lib/validate.js';
import { currentStaff, requireAuth, requireRole } from '../auth/auth.middleware.js';
import { DoctorModel } from './doctor.model.js';
import { doctorChangesSchema, doctorSchema } from './doctor.schema.js';
import { addDoctor, doctorView, updateDoctor } from './doctor.service.js';

export const doctorRouter = Router();
doctorRouter.use(requireAuth);

/** Every doctor of the person's own clinic, also those who are turned off. */
doctorRouter.get('/', async (req, res) => {
  const doctors = await DoctorModel.find({ clinic: currentStaff(req).clinic.id })
    .sort({ prefix: 1 })
    .lean();
  res.json({ doctors: doctors.map(doctorView) });
});

doctorRouter.post('/', requireRole('admin'), async (req, res) => {
  const details = validate(doctorSchema, req.body);
  const doctor = await addDoctor(new Types.ObjectId(currentStaff(req).clinic.id), details);
  res.status(201).json({ doctor: doctorView(doctor) });
});

doctorRouter.patch('/:doctorId', requireRole('admin'), async (req, res) => {
  const { clinic } = currentStaff(req);
  const _id = validate(objectId, req.params.doctorId);
  const changes = validate(doctorChangesSchema, req.body);

  const doctor = await DoctorModel.findOne({ _id, clinic: clinic.id }).lean();
  if (!doctor) throw new AppError(404, 'NOT_FOUND', 'We could not find this doctor.');

  res.json({ doctor: doctorView(await updateDoctor(doctor, clinic, changes)) });
});
