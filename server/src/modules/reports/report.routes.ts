import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../lib/validate.js';
import { currentStaff, requireAuth, requireRole } from '../auth/auth.middleware.js';
import { visitsCsv } from './report.csv.js';
import { loadReport, loadVisits } from './report.service.js';

const querySchema = z.object({ period: z.enum(['week', 'month']).default('week') });

export const reportRouter = Router();
reportRouter.use(requireAuth, requireRole('reception'));

reportRouter.get('/', async (req, res) => {
  const { period } = validate(querySchema, req.query);
  res.json({ report: await loadReport(currentStaff(req).clinic, period) });
});

reportRouter.get('/visits.csv', async (req, res) => {
  const { period } = validate(querySchema, req.query);
  const { clinic } = currentStaff(req);
  const visits = await loadVisits(clinic, period);

  res
    .type('text/csv')
    .attachment(`waitroam-${visits.from}-to-${visits.to}.csv`)
    .send(visitsCsv(visits, clinic.timezone));
});
