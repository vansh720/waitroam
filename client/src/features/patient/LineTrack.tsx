import { useLanguage } from '@/i18n/language';
import type { OpenToken } from './patient';

const MAX_AHEAD = 6;
const numberOf = (code: string) => code.split('-')[1];

/** The line from the room to the patient, one box per person. Long lines fold in the middle. */
export function LineTrack({ token }: { token: OpenToken }) {
  const { t } = useLanguage();
  const { ahead, nowServing } = token;
  const hidden = ahead.length > MAX_AHEAD ? ahead.length - (MAX_AHEAD - 1) : 0;
  const start = hidden ? ahead.slice(0, 3) : ahead;
  const end = hidden ? ahead.slice(-2) : [];

  const box =
    'grid h-11 min-w-0 flex-1 place-items-center rounded-xl pt-0.5 text-lg font-semibold tabular-nums [font-stretch:82%]';
  const other = `${box} bg-white/20 in-[.page-soon]:bg-white/50`;

  return (
    <div className="mt-6">
      <ol className="flex gap-1.5">
        {nowServing && (
          <li className={`${box} bg-now text-now-deep`}>
            <span className="sr-only">{t.token.inside} </span>
            {numberOf(nowServing)}
          </li>
        )}
        {start.map((code, index) => (
          <li
            key={code}
            className={
              index === 0 ? `${box} bg-soon text-soon-deep in-[.page-soon]:bg-white/50` : other
            }
          >
            {numberOf(code)}
          </li>
        ))}
        {hidden > 0 && (
          <li className={other}>
            <span aria-hidden="true">+{hidden}</span>
            <span className="sr-only">{t.token.more(hidden)}</span>
          </li>
        )}
        {end.map((code) => (
          <li key={code} className={other}>
            {numberOf(code)}
          </li>
        ))}
        <li
          className={`${box} bg-paper font-bold text-paper-ink in-[.page-soon]:bg-paper-ink in-[.page-soon]:text-white`}
          aria-current="true"
        >
          {numberOf(token.code)}
        </li>
      </ol>
      <p className="mt-2 flex justify-between font-semibold" aria-hidden="true">
        <span>{nowServing ? t.token.inside : ahead.length > 0 ? t.token.next : ''}</span>
        <span>{t.token.you}</span>
      </p>
    </div>
  );
}
