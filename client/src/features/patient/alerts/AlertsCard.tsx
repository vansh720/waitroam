import { Bell, BellOff, BellRing, Download, Share } from 'lucide-react';
import type { ReactNode } from 'react';
import { useLanguage } from '@/i18n/language';
import { useInstall } from '@/lib/pwa';
import type { PatientToken } from '../patient';
import { useAlerts } from './alerts';

const button =
  'inline-flex min-h-11 grow cursor-pointer items-center justify-center gap-2 rounded-xl px-4 pt-0.5 font-semibold focus-visible:outline-current disabled:opacity-60';

/** How this phone will call the patient, and what is missing for it. */
export function AlertsCard({ token }: { token: PatientToken }) {
  const { t } = useLanguage();
  const { state, isBusy, turnOn } = useAlerts(token);
  const install = useInstall();
  if (!state) return null;

  return (
    <section
      aria-label={t.alerts.label}
      className="mt-6 flex flex-col gap-2 rounded-2xl bg-white/15 px-4 py-3 in-[.page-soon]:bg-white/40"
    >
      {(state === 'off' || state === 'failed') && (
        <Line icon={<Bell />} text={t.alerts[state]}>
          <button
            type="button"
            onClick={turnOn}
            disabled={isBusy}
            className={`${button} bg-white text-[#10183a]`}
          >
            {state === 'off' ? t.alerts.turnOn : t.tryAgain}
          </button>
        </Line>
      )}
      {state === 'on' && <Line icon={<BellRing />} text={t.alerts.on} />}
      {state === 'blocked' && <Line icon={<BellOff />} text={t.alerts.blocked} />}
      {state === 'needs-home-screen' && <Line icon={<Share />} text={t.alerts.needsHomeScreen} />}
      {state === 'unavailable' && <Line icon={<Bell />} text={t.alerts.unavailable} />}

      {install && (
        <button
          type="button"
          onClick={install}
          className={`${button} border-[1.5px] border-current`}
        >
          <Download className="size-5" aria-hidden="true" />
          {t.alerts.install}
        </button>
      )}
    </section>
  );
}

function Line({ icon, text, children }: { icon: ReactNode; text: string; children?: ReactNode }) {
  return (
    <div
      className="flex flex-wrap items-center gap-3 [&_svg]:size-6 [&_svg]:shrink-0"
      role="status"
    >
      {icon}
      {/* A long text on a small phone moves the button to its own line, where it fills the width. */}
      <p className="flex-[999_1_9.5rem] leading-snug font-medium">{text}</p>
      {children}
    </div>
  );
}
