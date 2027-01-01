import { Router } from 'express';
import { authRouter } from './modules/auth/auth.routes.js';
import { doctorRouter } from './modules/doctors/doctor.routes.js';
import { healthRouter } from './modules/health/health.routes.js';
import { patientRouter } from './modules/queue/patient.routes.js';
import { queueRouter, tokenRouter } from './modules/queue/queue.routes.js';

/** Every feature module is mounted here, under /api. */
export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/doctors', doctorRouter);
apiRouter.use('/queues', queueRouter);
apiRouter.use('/tokens', tokenRouter);
apiRouter.use('/patient', patientRouter);
