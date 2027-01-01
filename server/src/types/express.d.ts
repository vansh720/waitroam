import type { SessionStaff } from '../modules/auth/auth.service.ts';

declare global {
  namespace Express {
    interface Request {
      staff?: SessionStaff;
    }
  }
}
