import { Router } from 'express';
import { authRouter } from './modules/auth/auth.routes.js';
import { clinicRouter } from './modules/clinics/clinic.routes.js';
import { doctorRouter } from './modules/doctors/doctor.routes.js';
import { healthRouter } from './modules/health/health.routes.js';
import { patientRouter } from './modules/queue/patient.routes.js';
import { queueRouter, tokenRouter } from './modules/queue/queue.routes.js';
import { reportRouter } from './modules/reports/report.routes.js';
import { staffRouter } from './modules/staff/staff.routes.js';

/** Every feature module is mounted here, under /api. */
export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/clinics', clinicRouter);
apiRouter.use('/doctors', doctorRouter);
apiRouter.use('/staff', staffRouter);
apiRouter.use('/queues', queueRouter);
apiRouter.use('/tokens', tokenRouter);
apiRouter.use('/reports', reportRouter);
apiRouter.use('/patient', patientRouter);
