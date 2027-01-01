import { Link } from 'react-router';
import { useLanguage } from '@/i18n/language';
import type { PatientToken } from '../patient';
import { PatientMessage } from '../PatientMessage';

type ClosedScreenProps = { token: PatientToken; status: 'done' | 'cancelled' | 'expired' };

export function ClosedScreen({ token, status }: ClosedScreenProps) {
  const { t } = useLanguage();
  return (
    <PatientMessage clinic={token.clinic.name} {...t[status]}>
      <Link
        to={`/c/${token.clinic.slug}`}
        className="flex min-h-14 items-center justify-center rounded-xl border-[1.5px] border-line bg-card pt-0.5 text-lg font-semibold"
      >
        {t.newToken}
      </Link>
    </PatientMessage>
  );
}
