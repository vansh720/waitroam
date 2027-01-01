import type { Person } from './settings';

export const ROLES: Record<Person['role'], { label: string; can: string }> = {
  reception: { label: 'Reception', can: 'Runs every line, and sees the analytics and the poster.' },
  doctor: { label: 'Doctor', can: 'Sees and runs their own line.' },
  admin: { label: 'Admin', can: 'Can do everything, also these settings.' },
};
