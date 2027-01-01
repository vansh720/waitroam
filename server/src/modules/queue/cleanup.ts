/** Patients are told that their name and number are removed after the day ends. This does it. */
import { everyHour } from '../../lib/every-hour.js';
import { logger } from '../../lib/logger.js';
import { dayIn } from '../../lib/time.js';
import { ClinicModel } from '../clinics/clinic.model.js';
import { TokenModel } from './token.model.js';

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

export function startCleanup() {
  everyHour(async () => {
    const removed = await removeOldPatientDetails();
    if (removed > 0) logger.info({ removed }, 'Removed old patient details');
  }, 'Could not remove old patient details');
}
