import { canStayAway } from '@/features/patient/patient';
import { formatTime } from '@/lib/format';
import { Bilingual } from './Bilingual';
import type { BoardRoom } from './board';

type RoomPanelProps = { room: BoardRoom; timezone: string; asOf: number };

/**
 * One doctor on the TV. Every size is in `em`, and the base size follows the space this panel has,
 * so it looks the same with one doctor or with six.
 */
export function RoomPanel({ room, timezone, asOf }: RoomPanelProps) {
  const { doctor, serving, breakUntil, next } = room;

  return (
    <li className="[container-type:size]">
      <div className="flex h-full flex-col gap-[1.1em] text-[min(1.776cqw,2.105cqh)]">
        <section
          // A new key starts the animation again when the patient is called again.
          key={serving?.calledAt}
          className={`flex min-h-0 flex-1 flex-col rounded-[2.5em] px-[2.9em] py-[2.4em] ${serving ? 'animate-call bg-now text-now-deep' : 'bg-board-card'}`}
        >
          <header className="flex items-start justify-between gap-[2em]">
            <div className="min-w-0">
              <h2 className="line-clamp-2 text-[3.4em] leading-[1.1] font-bold">{doctor.name}</h2>
              <p className="text-[2.6em] leading-[1.35] font-medium">
                {serving ? <Bilingual en="Please go in" hi="अंदर आइए" /> : doctor.speciality}
              </p>
            </div>
            <p
              className={`max-w-[45%] shrink-0 rounded-[1.4em] px-[1.6em] pt-[0.9em] pb-[0.5em] text-center ${serving ? 'bg-now-deep text-white' : 'bg-board'}`}
            >
              <span className="block text-[3.4em] leading-[1.1] font-bold">{doctor.room}</span>
            </p>
          </header>

          <div className="grid min-h-0 flex-1 place-items-center">
            {serving ? (
              <p className="text-[24.4em] token-number font-extrabold whitespace-nowrap">
                {serving.code}
              </p>
            ) : (
              <EmptyRoom message={emptyMessage(room, timezone)} />
            )}
          </div>
        </section>

        <NextCodes
          next={next}
          isSoon={!breakUntil || !canStayAway(minutesUntil(breakUntil, asOf))}
        />
      </div>
    </li>
  );
}

const minutesUntil = (date: string, from: number) => (new Date(date).getTime() - from) / 60_000;

/** What patients should know while nobody is inside. */
function emptyMessage({ breakUntil, next }: BoardRoom, timezone: string) {
  if (breakUntil) {
    const time = formatTime(breakUntil, timezone);
    return { en: `On a break until ${time}`, hi: `${time} तक ब्रेक` };
  }
  return next.length > 0
    ? { en: 'Please wait', hi: 'कृपया इंतज़ार करें' }
    : { en: 'Take a token', hi: 'टोकन लीजिए' };
}

function EmptyRoom({ message }: { message: { en: string; hi: string } }) {
  return (
    <div className="text-center leading-[1.2]">
      <p className="text-[4.6em] font-bold text-balance">{message.en}</p>
      <p lang="hi" className="mt-[0.2em] text-[3.6em] font-medium text-board-ink">
        {message.hi}
      </p>
    </div>
  );
}

function NextCodes({ next, isSoon }: { next: string[]; isSoon: boolean }) {
  const [first, ...later] = next;
  if (!first) {
    return (
      <p className="flex h-[11em] items-center justify-center rounded-[2em] bg-board-card text-board-ink">
        <span className="text-[2.6em] font-medium">
          <Bilingual en="No one is waiting" hi="कोई इंतज़ार में नहीं है" />
        </span>
      </p>
    );
  }

  return (
    <div className="flex h-[11em] gap-[1.1em]">
      <p
        className={`flex flex-col justify-between rounded-[2em] px-[1.9em] pt-[1.4em] pb-[1.2em] ${later.length > 0 ? 'w-[19em] shrink-0' : 'flex-1'} ${isSoon ? 'bg-soon text-soon-deep' : 'bg-board-card'}`}
      >
        <span className="text-[2.2em] leading-none font-semibold">
          <Bilingual en="Next" hi="अगला" />
        </span>
        <span className="text-[6.25em] token-number font-extrabold whitespace-nowrap">{first}</span>
      </p>
      {later.length > 0 && (
        <ol
          aria-label="After that"
          className="grid flex-1 grid-cols-3 items-center rounded-[2em] bg-board-card px-[1em] text-board-ink"
        >
          {later.map((code) => (
            <li key={code} className="text-center">
              <span className="text-[4.4em] token-number whitespace-nowrap">{code}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
