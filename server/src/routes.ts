import { Router } from 'express';
import { healthRouter } from './modules/health/health.routes.js';

/** Every feature module is mounted here, under /api. */
export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
