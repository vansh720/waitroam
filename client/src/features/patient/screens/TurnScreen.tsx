import { DoorOpen } from 'lucide-react';
import { OfflineNotice } from '@/components/OfflineNotice';
import { errorText, useLanguage } from '@/i18n/language';
import { useTokenAction, type OpenToken } from '../patient';
import { PatientPage } from '../PatientPage';
import { Ticket, TicketTear } from '../Ticket';

type TurnScreenProps = {
  token: OpenToken;
  /** When the phone lost contact with the server, or null while it is connected. */
  staleSince: number | null;
};

export function TurnScreen({ token, staleSince }: TurnScreenProps) {
  const { t, formatTime } = useLanguage();
  const delay = useTokenAction(token.publicId, 'delay');
  const { clinic, doctor } = token;
  const roomSize = doctor.room.length > 8 ? 'text-[min(3rem,14cqi)]' : 'text-7xl';

  return (
    <PatientPage tone="now" title={clinic.name} subtitle={`${doctor.name}, ${doctor.room}`}>
      {staleSince !== null && (
        <OfflineNotice
          title={t.offline.title}
          text={t.offline.text(formatTime(staleSince, clinic.timezone))}
        />
      )}

      <div role="status" className="mt-10 animate-rise">
        <h1 className="text-7xl leading-[0.95] font-extrabold tracking-tight text-balance">
          {t.turn.title}
        </h1>
        <p className="mt-4 text-xl font-medium">{t.turn.text(doctor.name)}</p>
      </div>

      <div className="mt-8">
        <Ticket>
          <div className="flex items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="font-semibold text-paper-mute">{t.turn.goTo}</p>
              <p className={`mt-4 token-number wrap-anywhere ${roomSize}`}>{doctor.room}</p>
            </div>
            <span className="grid size-19 shrink-0 place-items-center rounded-3xl bg-now text-now-deep">
              <DoorOpen className="size-10" aria-hidden="true" />
            </span>
          </div>
          <TicketTear />
          <div className="flex items-center justify-between">
            <p className="text-paper-mute">{t.turn.show}</p>
            <p className="pt-1 text-4xl token-number">{token.code}</p>
          </div>
        </Ticket>
      </div>

      <div className="mt-auto pt-8">
        {delay.isError && (
          <p role="alert" className="mb-3 font-semibold">
            {errorText(delay.error, t)}
          </p>
        )}
        {token.canDelay && (
          <>
            <p className="mb-3 text-center">{t.turn.delayNote}</p>
            <button
              type="button"
              onClick={() => delay.mutate()}
              disabled={delay.isPending}
              className="min-h-14 w-full cursor-pointer rounded-xl border-2 border-current pt-0.5 text-lg font-semibold focus-visible:outline-current disabled:opacity-60"
            >
              {t.turn.delay}
            </button>
          </>
        )}
      </div>
    </PatientPage>
  );
}
