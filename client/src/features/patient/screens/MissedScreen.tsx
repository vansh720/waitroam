import { MapPin } from 'lucide-react';
import { Button } from '@/components/Button';
import { errorText, useLanguage } from '@/i18n/language';
import { useTokenAction, type OpenToken } from '../patient';
import { PatientPage } from '../PatientPage';
import { Ticket, TicketTear } from '../Ticket';

export function MissedScreen({ token }: { token: OpenToken }) {
  const { t } = useLanguage();
  const rejoin = useTokenAction(token.publicId, 'rejoin');
  const { clinic, doctor, place } = token;

  return (
    <PatientPage tone="plain" title={clinic.name} subtitle={`${doctor.name}, ${doctor.room}`}>
      <div role="status">
        <h1 className="mt-10 text-5xl leading-none font-bold tracking-tight text-balance">
          {t.missed.title}
        </h1>
        <p className="mt-3 text-lg text-mute">{t.missed.text(token.code, token.callCount)}</p>
      </div>

      <div className="mt-7">
        <Ticket>
          <p className="font-semibold text-paper-mute">{t.missed.ifRejoin}</p>
          <div className="mt-6 flex items-end justify-between gap-4">
            <p className="shrink-0 text-7xl token-number whitespace-nowrap">{token.code}</p>
            {place && (
              <p className="text-right leading-snug">
                <span className="block text-lg font-semibold">
                  {place.ahead} {t.token.peopleAhead(place.ahead)}
                </span>
                <span className="text-paper-mute">{t.join.wait(place.waitMinutes)}</span>
              </p>
            )}
          </div>
          <TicketTear />
          <p className="flex items-center gap-2.5">
            <MapPin className="size-5 shrink-0" aria-hidden="true" />
            {t.missed.note}
          </p>
        </Ticket>
      </div>

      <div className="mt-auto flex flex-col items-center gap-2 pt-8">
        {rejoin.isError && (
          <p role="alert" className="font-medium text-danger">
            {errorText(rejoin.error, t)}
          </p>
        )}
        <Button className="min-h-14 w-full" busy={rejoin.isPending} onClick={() => rejoin.mutate()}>
          {t.missed.rejoin}
        </Button>
      </div>
    </PatientPage>
  );
}
