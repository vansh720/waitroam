/** Patients are told that their name and number are removed after the day ends. This does it. */
import { logger } from '../../lib/logger.js';
import { dayIn } from '../../lib/time.js';
import { ClinicModel } from '../clinics/clinic.model.js';
import { TokenModel } from './token.model.js';

const HOUR = 60 * 60 * 1000;

/** The tokens stay for the reports, without anything that says who the patient was. */
export async function removeOldPatientDetails(now = new Date()) {
  const clinics = await ClinicModel.find({}, { timezone: 1 }).lean();
  let removed = 0;

  for (const clinic of clinics) {
    const result = await TokenModel.updateMany(
      {
        clinic: clinic._id,
        day: { $lt: dayIn(clinic.timezone, now) },
        $or: [{ patientName: { $exists: true } }, { phone: { $exists: true } }],
      },
      { $unset: { patientName: 1, phone: 1 } },
    );
    removed += result.modifiedCount;
  }
  return removed;
}

/** Runs at start and every hour. Running it twice does no harm, so no job queue is needed. */
export function startCleanup() {
  const run = () =>
    removeOldPatientDetails()
      .then((removed) => removed && logger.info({ removed }, 'Removed old patient details'))
      .catch((error: unknown) => logger.error(error, 'Could not remove old patient details'));

  void run();
  setInterval(run, HOUR).unref();
}
