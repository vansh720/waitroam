import { Navigate, useParams } from 'react-router';
import { useTurnAlert } from '@/features/patient/alerts/alerts';
import { savedToken, useToken } from '@/features/patient/patient';
import { ClosedScreen } from '@/features/patient/screens/ClosedScreen';
import { MissedScreen } from '@/features/patient/screens/MissedScreen';
import { TurnScreen } from '@/features/patient/screens/TurnScreen';
import { WaitingScreen } from '@/features/patient/screens/WaitingScreen';
import { LoadError, PatientLoading } from '@/features/patient/PatientMessage';
import { useLanguage } from '@/i18n/language';
import { useTokenManifest } from '@/lib/pwa';
import { staleSince } from '@/lib/query-client';

/** One link for the whole visit. The screen follows the state of the token. */
export function TokenPage() {
  const { publicId = '' } = useParams();
  const { t } = useLanguage();
  const query = useToken(publicId);
  useTurnAlert(query.data);
  useTokenManifest(publicId);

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

  // An installed app keeps opening the token it was installed from, so it moves on to the latest.
  const latest = savedToken(token.clinic.slug);
  if (token.status === 'expired' && latest && latest !== publicId) {
    return <Navigate to={`/t/${latest}`} replace />;
  }

  switch (token.status) {
    case 'waiting':
      return (
        <WaitingScreen
          token={token}
          staleSince={staleSince(query)}
          isLive={query.isFetchedAfterMount}
        />
      );
    case 'serving':
      return <TurnScreen token={token} staleSince={staleSince(query)} />;
    case 'missed':
      return <MissedScreen token={token} />;
    default:
      return <ClosedScreen token={token} status={token.status} />;
  }
}
