import { Router } from 'express';
import { AppError } from '../../lib/app-error.js';
import { limitRequests } from '../../lib/limit.js';
import { validate } from '../../lib/validate.js';
import { startSession } from '../auth/auth.cookie.js';
import { currentStaff, requireAuth, requireRole } from '../auth/auth.middleware.js';
import { ClinicModel } from './clinic.model.js';
import { clinicSchema, newClinicSchema } from './clinic.schema.js';
import { setUpClinic } from './clinic.service.js';
import { clinicView } from './clinic.view.js';

const newClinicLimiter = limitRequests({
  minutes: 60,
  limit: 20,
  message: 'Too many tries from here. Please wait an hour.',
});

export const clinicRouter = Router();

/** Open to everyone: a new clinic, its first doctor and its admin, who is signed in right away. */
clinicRouter.post('/', newClinicLimiter, async (req, res) => {
  const admin = await setUpClinic(validate(newClinicSchema, req.body));
  res.status(201);
  await startSession(res, { staffId: admin._id.toString(), version: admin.sessionVersion });
});

clinicRouter.get('/mine', requireAuth, async (req, res) => {
  const clinic = await ClinicModel.findById(currentStaff(req).clinic.id).lean();
  if (!clinic) throw new AppError(404, 'NOT_FOUND', 'We could not find this clinic.');
  res.json({ clinic: clinicView(clinic) });
});

/** The link stays the same when the name changes, because it is on the printed poster. */
clinicRouter.patch('/mine', requireAuth, requireRole('admin'), async (req, res) => {
  const clinic = await ClinicModel.findByIdAndUpdate(
    currentStaff(req).clinic.id,
    validate(clinicSchema, req.body),
    { returnDocument: 'after', runValidators: true },
  ).lean();
  if (!clinic) throw new AppError(404, 'NOT_FOUND', 'We could not find this clinic.');
  res.json({ clinic: clinicView(clinic) });
});
