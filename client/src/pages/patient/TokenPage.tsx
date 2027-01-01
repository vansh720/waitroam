import { useParams } from 'react-router';
import { useToken } from '@/features/patient/patient';
import { ClosedScreen } from '@/features/patient/screens/ClosedScreen';
import { MissedScreen } from '@/features/patient/screens/MissedScreen';
import { TurnScreen } from '@/features/patient/screens/TurnScreen';
import { WaitingScreen } from '@/features/patient/screens/WaitingScreen';
import { LoadError, PatientLoading } from '@/features/patient/PatientMessage';
import { useLanguage } from '@/i18n/language';

/** One link for the whole visit. The screen follows the state of the token. */
export function TokenPage() {
  const { publicId = '' } = useParams();
  const { t } = useLanguage();
  const query = useToken(publicId);

  if (query.isPending && query.fetchStatus !== 'paused') return <PatientLoading />;
  if (!query.data) {
    return (
      <LoadError
        error={query.error}
        notFound={{ title: t.errors.tokenTitle, text: t.errors.tokenText }}
        onRetry={() => void query.refetch()}
        busy={query.isFetching}
      />
    );
  }

  const token = query.data;
  const isStale = query.isRefetchError || query.fetchStatus === 'paused';
  const staleSince = isStale ? query.dataUpdatedAt : null;

  switch (token.status) {
    case 'waiting':
      return <WaitingScreen token={token} staleSince={staleSince} />;
    case 'serving':
      return <TurnScreen token={token} />;
    case 'missed':
      return <MissedScreen token={token} />;
    default:
      return <ClosedScreen token={token} status={token.status} />;
  }
}
