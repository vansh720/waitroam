import { Router } from 'express';
import { authRouter } from './modules/auth/auth.routes.js';
import { doctorRouter } from './modules/doctors/doctor.routes.js';
import { healthRouter } from './modules/health/health.routes.js';

/** Every feature module is mounted here, under /api. */
export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/doctors', doctorRouter);
