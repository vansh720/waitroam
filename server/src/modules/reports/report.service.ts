import { Types } from 'mongoose';
import { daysUntil, dayIn } from '../../lib/time.js';
import { DoctorModel } from '../doctors/doctor.model.js';
import { LONGEST_VISIT } from '../queue/queue.js';
import { TokenModel, type Token } from '../queue/token.model.js';
import { buildReport, PERIODS, TREND_DAYS, type HourCount, type Period } from './report.js';

type Clinic = { id: string; timezone: string };

const MINUTE = 60_000;

export async function loadReport(clinic: Clinic, period: Period) {
  const days = daysUntil(dayIn(clinic.timezone), TREND_DAYS);
  const [counts, visitTimes] = await Promise.all([
    countByHour(clinic, days[0]!),
    measureVisits(clinic, days.at(-PERIODS[period])!),
  ]);
  return { ...buildReport(counts, days, period), visitTimes };
}

/** The database does the counting, so the size of the answer does not grow with the clinic. */
function countByHour({ id, timezone }: Clinic, from: string) {
  return TokenModel.aggregate<HourCount>([
    { $match: { clinic: new Types.ObjectId(id), day: { $gte: from } } },
    {
      $group: {
        // By the time a patient came, because that is when one more doctor would have helped.
        _id: { day: '$day', hour: { $hour: { date: '$createdAt', timezone } } },
        seen: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } },
        called: { $sum: { $cond: [{ $gt: ['$calledAt', null] }, 1, 0] } },
        // Nothing is added for a patient who was never called.
        waited: { $sum: { $divide: [{ $subtract: ['$calledAt', '$createdAt'] }, MINUTE] } },
      },
    },
    { $project: { _id: 0, day: '$_id.day', hour: '$_id.hour', seen: 1, called: 1, waited: 1 } },
  ]);
}

/** Minutes per patient for each doctor, slowest first. */
async function measureVisits({ id }: Clinic, from: string) {
  const clinic = new Types.ObjectId(id);
  const [visits, doctors] = await Promise.all([
    TokenModel.aggregate<{ _id: Types.ObjectId; minutes: number }>([
      { $match: { clinic, day: { $gte: from }, status: 'done' } },
      {
        $project: {
          doctor: 1,
          minutes: { $divide: [{ $subtract: ['$finishedAt', '$calledAt'] }, MINUTE] },
        },
      },
      // A longer visit usually means that somebody forgot to press "Done".
      { $match: { minutes: { $lte: LONGEST_VISIT } } },
      { $group: { _id: '$doctor', minutes: { $avg: '$minutes' } } },
    ]),
    DoctorModel.find({ clinic }, { name: 1, prefix: 1 }).sort({ prefix: 1 }).lean(),
  ]);

  return doctors.flatMap(({ _id, name }) => {
    const visit = visits.find((other) => other._id.equals(_id));
    return visit ? { doctor: name, minutes: Math.max(1, Math.round(visit.minutes)) } : [];
  });
}

/** Every token of the period, without anything that says who the patient was. */
export async function loadVisits(clinic: Clinic, period: Period) {
  const days = daysUntil(dayIn(clinic.timezone), PERIODS[period]);
  const [tokens, doctors] = await Promise.all([
    TokenModel.find(
      { clinic: clinic.id, day: { $gte: days[0]! } },
      { patientName: 0, phone: 0, publicId: 0 },
    )
      .sort({ day: 1, doctor: 1, number: 1 })
      .lean<Token[]>(),
    DoctorModel.find({ clinic: clinic.id }).lean(),
  ]);
  return { from: days[0]!, to: days.at(-1)!, tokens, doctors };
}
