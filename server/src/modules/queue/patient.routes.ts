/** Open to everyone. A patient's private link is the only key to their token. */
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { AppError } from '../../lib/app-error.js';
import { dayIn } from '../../lib/time.js';
import { validate } from '../../lib/validate.js';
import { ClinicModel } from '../clinics/clinic.model.js';
import { DoctorModel } from '../doctors/doctor.model.js';
import { joinSchema } from './queue.schema.js';
import {
  addToken,
  cancel,
  checkPhoneLimit,
  letOthersGo,
  lineToday,
  putBack,
  type Line,
} from './queue.service.js';
import { boardRoomView, clinicView, joinOptionView, patientTokenView } from './queue.views.js';
import { TokenModel, type Token } from './token.model.js';

/** High enough for a full waiting room that shares one Wi-Fi address. */
const joinLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 40,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_req, _res, next) =>
    next(new AppError(429, 'TOO_MANY_TRIES', 'Too many tokens from here. Please ask at the desk.')),
});

async function findClinic(slug: string) {
  const clinic = await ClinicModel.findOne({ slug: slug.toLowerCase() }).lean();
  if (!clinic) throw new AppError(404, 'NOT_FOUND', 'We could not find this clinic.');
  return clinic;
}

/** Every doctor's line at the clinic today, each turned into what one screen needs. */
async function viewLines<View>(
  clinic: Awaited<ReturnType<typeof findClinic>>,
  view: (line: Line) => Promise<View>,
) {
  const doctors = await DoctorModel.find({ clinic: clinic._id, isActive: true })
    .sort({ prefix: 1 })
    .lean();
  return Promise.all(doctors.map((doctor) => view(lineToday(doctor, clinic))));
}

async function findToken(publicId: string) {
  const token = await TokenModel.findOne({ publicId }).lean<Token>();
  const [clinic, doctor] = token
    ? await Promise.all([
        ClinicModel.findById(token.clinic).lean(),
        DoctorModel.findById(token.doctor).lean(),
      ])
    : [];
  if (!token || !clinic || !doctor) {
    throw new AppError(404, 'NOT_FOUND', 'We could not find this token.');
  }

  const today = dayIn(clinic.timezone);
  const view = (current: Token) =>
    patientTokenView({ doctor, day: token.day }, current, clinic, today);

  return { token, view, isToday: token.day === today };
}

export const patientRouter = Router();

patientRouter.get('/clinics/:slug', async (req, res) => {
  const clinic = await findClinic(req.params.slug);
  res.json({ clinic: clinicView(clinic), doctors: await viewLines(clinic, joinOptionView) });
});

/** For the TV in the waiting room. */
patientRouter.get('/clinics/:slug/board', async (req, res) => {
  const clinic = await findClinic(req.params.slug);
  res.json({ clinic: clinicView(clinic), rooms: await viewLines(clinic, boardRoomView) });
});

patientRouter.post('/clinics/:slug/tokens', joinLimiter, async (req, res) => {
  const clinic = await findClinic(req.params.slug as string);
  const { doctorId, name, phone } = validate(joinSchema, req.body);

  const doctor = await DoctorModel.findOne({
    _id: doctorId,
    clinic: clinic._id,
    isActive: true,
  }).lean();
  if (!doctor) throw new AppError(404, 'NOT_FOUND', 'We could not find this doctor.');

  const line = lineToday(doctor, clinic);
  await checkPhoneLimit(line, phone);
  const { publicId } = await addToken(line, { name, phone, source: 'qr' });

  res.status(201).json({ publicId });
});

patientRouter.get('/tokens/:publicId', async (req, res) => {
  const { token, view } = await findToken(req.params.publicId);
  res.json({ token: await view(token) });
});

/** Runs a change on the patient's own token and answers with its new state. */
function patientAction(path: string, action: (token: Token) => Promise<void>) {
  patientRouter.post(`/tokens/:publicId/${path}`, async (req, res) => {
    const publicId = req.params.publicId as string;
    const { token, view, isToday } = await findToken(publicId);
    if (!isToday) throw new AppError(409, 'TOKEN_EXPIRED', 'This token is from another day.');

    await action(token);
    const updated = await TokenModel.findOne({ publicId }).lean<Token>();
    res.json({ token: await view(updated!) });
  });
}

patientAction('cancel', cancel);
patientAction('rejoin', putBack);
patientAction('delay', letOthersGo);
