import { Coffee, Navigation } from 'lucide-react';
import { OfflineNotice } from '@/components/OfflineNotice';
import { useLanguage } from '@/i18n/language';
import { CancelToken } from '../CancelToken';
import { LineTrack } from '../LineTrack';
import type { OpenToken, Place } from '../patient';
import { PatientPage } from '../PatientPage';
import { Ticket, TicketTear } from '../Ticket';

/** From here on the patient should be walking back. */
const ALMOST = 2;
/** Time to get back to the clinic, in minutes. */
const WAY_BACK = 15;

type WaitingScreenProps = {
  token: OpenToken;
  /** When the phone lost contact with the server, or null while it is connected. */
  staleSince: number | null;
};

export function WaitingScreen({ token, staleSince }: WaitingScreenProps) {
  const { t, formatTime } = useLanguage();
  const { clinic, doctor, place, breakUntil } = token;
  if (!place) return null;

  const time = (date: string | number) => formatTime(date, clinic.timezone);
  const hasTime = place.waitMinutes > WAY_BACK + 5;
  // During a long break even the next patient can stay away a little longer.
  const isAlmost = place.ahead <= ALMOST && !(breakUntil && hasTime);

  return (
    <PatientPage
      tone={isAlmost ? 'soon' : 'wait'}
      title={clinic.name}
      subtitle={`${doctor.name}, ${doctor.room}`}
    >
      {staleSince !== null && (
        <OfflineNotice title={t.offline.title} text={t.offline.text(time(staleSince))} />
      )}

      <div className="mt-5">
        <Ticket>
          <div className="flex items-center justify-between">
            <h1 className="font-semibold text-paper-mute">{t.token.yours}</h1>
            {staleSince === null && (
              <p className="flex items-center gap-2 font-semibold text-[#0a6b41]">
                <span className="size-2.5 rounded-full bg-live motion-safe:animate-pulse" />
                {t.token.live}
              </p>
            )}
          </div>
          <p className="mt-7 text-[min(9.25rem,48cqi)] token-number whitespace-nowrap">
            {token.code}
          </p>
          <TicketTear />
          <dl className="flex items-end justify-between">
            <div className="flex flex-col-reverse">
              <dt className="mt-1.5 text-paper-mute">{t.token.peopleAhead(place.ahead)}</dt>
              <dd className="text-5xl token-number">{place.ahead}</dd>
            </div>
            <div className="flex flex-col-reverse text-right">
              <dt className="mt-1.5 text-paper-mute">
                {staleSince === null ? t.token.minutes : t.token.minutesAsOf(time(staleSince))}
              </dt>
              <dd className="text-5xl token-number">~{place.waitMinutes}</dd>
            </div>
          </dl>
        </Ticket>
      </div>

      <LineTrack token={token} />

      {breakUntil && (
        <p className="mt-5 flex items-center gap-2.5 text-lg leading-snug font-medium">
          <Coffee className="size-6 shrink-0" aria-hidden="true" />
          {t.token.onBreak(doctor.name, time(breakUntil))}
        </p>
      )}

      <p
        role="status"
        className="mt-6 text-[1.65rem] leading-tight font-bold tracking-tight text-balance"
      >
        <Advice
          place={place}
          isAlmost={isAlmost}
          hasTime={hasTime}
          isOffline={staleSince !== null}
          time={time}
        />
      </p>

      <div className="mt-auto pt-8">
        {isAlmost && clinic.address && (
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${clinic.name}, ${clinic.address}`)}`}
            target="_blank"
            rel="noreferrer"
            className="mb-3 flex min-h-14 items-center justify-center gap-2.5 rounded-xl bg-[#10183a] pt-0.5 text-lg font-semibold text-white"
          >
            <Navigation className="size-5" aria-hidden="true" />
            {t.token.directions}
          </a>
        )}
        <div className="flex items-center justify-between gap-4">
          <p>
            {t.token.expectedAt}{' '}
            <strong className="whitespace-nowrap">{time(place.expectedAt)}</strong>
          </p>
          <CancelToken publicId={token.publicId} code={token.code} />
        </div>
      </div>
    </PatientPage>
  );
}

type AdviceProps = {
  place: Place;
  isAlmost: boolean;
  hasTime: boolean;
  isOffline: boolean;
  time: (date: number) => string;
};

/** What to do now, in one sentence. */
function Advice({ place, isAlmost, hasTime, isOffline, time }: AdviceProps) {
  const { t } = useLanguage();
  const backBy = time(new Date(place.expectedAt).getTime() - WAY_BACK * 60_000);

  if (isAlmost) return place.ahead === 0 ? t.token.youAreNext : t.token.comeBack;
  if (!hasTime) return t.token.stayNear;
  return isOffline ? t.token.backBy(backBy) : t.token.freeUntil(backBy);
}
