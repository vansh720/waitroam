import { Router, type Request } from 'express';
import type { Types } from 'mongoose';
import { AppError } from '../../lib/app-error.js';
import { objectId } from '../../lib/fields.js';
import { validate } from '../../lib/validate.js';
import { currentStaff, requireAuth, requireRole } from '../auth/auth.middleware.js';
import { DoctorModel } from '../doctors/doctor.model.js';
import { addTokenSchema, breakSchema, callNextSchema, prioritySchema } from './queue.schema.js';
import {
  addToken,
  callAgain,
  callNext,
  cancel,
  lineToday,
  markMissed,
  putBack,
  setPriority,
  takeBreak,
  type Line,
} from './queue.service.js';
import { staffQueueView } from './queue.views.js';
import { TokenModel, type Token } from './token.model.js';

/** Finds a line in the person's own clinic. Doctors can only open their own. */
async function openLine(req: Request, doctorId: Types.ObjectId): Promise<Line> {
  const staff = currentStaff(req);
  const doctor = await DoctorModel.findOne({
    _id: doctorId,
    clinic: staff.clinic.id,
    isActive: true,
  }).lean();

  if (!doctor) throw new AppError(404, 'NOT_FOUND', 'We could not find this doctor.');
  if (staff.role === 'doctor' && staff.doctorId !== doctorId.toString()) {
    throw new AppError(403, 'NOT_ALLOWED', 'You can only manage your own queue.');
  }
  return lineToday(doctor, staff.clinic);
}

export const queueRouter = Router();
queueRouter.use(requireAuth);

/** Every line in the clinic today. Doctors get only their own. */
queueRouter.get('/', async (req, res) => {
  const { clinic, role, doctorId } = currentStaff(req);
  const doctors = await DoctorModel.find({
    clinic: clinic.id,
    isActive: true,
    ...(role === 'doctor' ? { _id: doctorId } : {}),
  })
    .sort({ prefix: 1 })
    .lean();

  const queues = await Promise.all(
    doctors.map((doctor) => staffQueueView(lineToday(doctor, clinic))),
  );
  res.json({ queues });
});

queueRouter.post('/:doctorId/tokens', requireRole('reception'), async (req, res) => {
  const line = await openLine(req, validate(objectId, req.params.doctorId));
  const token = await addToken(line, validate(addTokenSchema, req.body));

  const queue = await staffQueueView(line);
  res.status(201).json({ tokenId: token._id.toString(), queue });
});

queueRouter.post('/:doctorId/next', async (req, res) => {
  const line = await openLine(req, validate(objectId, req.params.doctorId));
  await callNext(line, validate(callNextSchema, req.body).current);

  res.json({ queue: await staffQueueView(line) });
});

queueRouter.post('/:doctorId/break', async (req, res) => {
  const line = await openLine(req, validate(objectId, req.params.doctorId));
  await takeBreak(line, validate(breakSchema, req.body));

  res.json({ queue: await staffQueueView(line) });
});

export const tokenRouter = Router();
tokenRouter.use(requireAuth);

/** Runs a change on one of today's tokens and answers with the updated line. */
function tokenAction(path: string, action: (token: Token, req: Request) => Promise<void>) {
  tokenRouter.post(`/:tokenId/${path}`, async (req, res) => {
    const token = await TokenModel.findOne({
      _id: validate(objectId, req.params.tokenId),
      clinic: currentStaff(req).clinic.id,
    }).lean<Token>();
    if (!token) throw new AppError(404, 'NOT_FOUND', 'We could not find this token.');

    const line = await openLine(req, token.doctor);
    if (token.day !== line.day) {
      throw new AppError(409, 'TOKEN_EXPIRED', 'This token is from another day.');
    }

    await action(token, req);
    res.json({ queue: await staffQueueView(line) });
  });
}

tokenAction('call-again', callAgain);
tokenAction('missed', markMissed);
tokenAction('put-back', putBack);
tokenAction('cancel', cancel);
tokenAction('priority', (token, req) =>
  setPriority(token, validate(prioritySchema, req.body).priority),
);
