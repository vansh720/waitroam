import { useStaff } from '@/app/StaffLayout';
import { DoctorPage } from './DoctorPage';
import { QueuePage } from './QueuePage';

/** The first screen after signing in depends on the person's job. */
export function StaffHomePage() {
  return useStaff().role === 'doctor' ? <DoctorPage /> : <QueuePage />;
}
