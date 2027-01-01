/** The people who can sign in to a clinic. Only its admins can see and change them. */
import { Router, type Request } from 'express';
import { Types } from 'mongoose';
import { AppError } from '../../lib/app-error.js';
import { objectId } from '../../lib/fields.js';
import { validate } from '../../lib/validate.js';
import { currentStaff, requireAuth, requireRole } from '../auth/auth.middleware.js';
import { setPassword } from '../auth/auth.service.js';
import { DoctorModel } from '../doctors/doctor.model.js';
import { StaffModel } from './staff.model.js';
import { newStaffSchema, passwordSchema } from './staff.schema.js';
import { addStaff, staffView } from './staff.service.js';

const notFound = () => new AppError(404, 'NOT_FOUND', 'We could not find this person.');

/** Another person in the same clinic. This also means that the last admin can never be removed. */
async function findColleague(req: Request) {
  const admin = currentStaff(req);
  const _id = validate(objectId, req.params.staffId);
  if (admin.id === _id.toString()) {
    throw new AppError(409, 'OWN_LOGIN', 'You cannot do this to your own login.');
  }

  const staff = await StaffModel.findOne({ _id, clinic: admin.clinic.id }).lean();
  if (!staff) throw notFound();
  return staff;
}

export const staffRouter = Router();
staffRouter.use(requireAuth, requireRole('admin'));

staffRouter.get('/', async (req, res) => {
  const staff = await StaffModel.find({ clinic: currentStaff(req).clinic.id, isActive: true })
    .sort({ createdAt: 1 })
    .lean();
  res.json({ staff: staff.map(staffView) });
});

staffRouter.post('/', async (req, res) => {
  const clinic = new Types.ObjectId(currentStaff(req).clinic.id);
  const input = validate(newStaffSchema, req.body);

  if (input.role !== 'doctor') {
    res.status(201).json({ staff: staffView(await addStaff({ ...input, clinic })) });
    return;
  }

  const { doctorId, ...details } = input;
  const doctor = await DoctorModel.findOne({ _id: doctorId, clinic }).lean();
  if (!doctor) throw new AppError(404, 'NOT_FOUND', 'We could not find this doctor.');
  const staff = await addStaff({ ...details, clinic, name: doctor.name, doctor: doctorId });
  res.status(201).json({ staff: staffView(staff) });
});

/** For someone who forgot theirs. It signs them out everywhere. */
staffRouter.put('/:staffId/password', async (req, res) => {
  const { _id } = await findColleague(req);
  await setPassword(_id.toString(), validate(passwordSchema, req.body).password);
  res.status(204).end();
});

/** Nothing else points to a login, so it is deleted and its email is free again. */
staffRouter.delete('/:staffId', async (req, res) => {
  const { _id } = await findColleague(req);
  await StaffModel.deleteOne({ _id });
  res.status(204).end();
});
