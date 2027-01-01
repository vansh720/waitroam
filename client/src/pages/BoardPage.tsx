import { Maximize, WifiOff } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { useParams } from 'react-router';
import { LogoMark } from '@/components/Logo';
import { Bilingual } from '@/features/board/Bilingual';
import { useBoard } from '@/features/board/board';
import { RoomPanel } from '@/features/board/RoomPanel';
import { useCallSound } from '@/features/board/useCallSound';
import { useWakeLock } from '@/features/board/useWakeLock';
import { ApiError } from '@/lib/api';
import { formatTime } from '@/lib/format';
import { staleSince } from '@/lib/query-client';

/** The TV in the waiting room: who goes in now and who is next, for everyone without a phone. */
export function BoardPage() {
  const { slug = '' } = useParams();
  const query = useBoard(slug);
  const sound = useCallSound(query.data?.rooms);
  useWakeLock();

  if (!query.data) {
    return (
      <Screen>
        <p role="status" className="m-auto text-[3.5em] font-semibold">
          {boardMessage(query.error)}
        </p>
      </Screen>
    );
  }

  const { clinic, rooms } = query.data;
  const lostAt = staleSince(query);

  function start() {
    sound.turnOn();
    // Some TV browsers have no full screen. The board works without it.
    document.documentElement.requestFullscreen?.().catch(() => undefined);
  }

  return (
    <Screen>
      <header className="flex items-center justify-between gap-[2em]">
        <div className="flex min-w-0 items-center gap-[1.25em]">
          <LogoMark className="size-[3.75em] shrink-0 text-[#4a62ff]" />
          <h1 className="truncate pt-[0.15em] text-[2.75em] font-bold">{clinic.name}</h1>
        </div>
        <Clock timezone={clinic.timezone} />
      </header>

      {rooms.length > 0 ? (
        <ul
          style={gridFor(rooms.length)}
          className="my-[1.6em] grid min-h-0 flex-1 auto-rows-fr grid-cols-[repeat(var(--across),minmax(0,1fr))] gap-[1.6em] portrait:grid-cols-[repeat(var(--down),minmax(0,1fr))]"
        >
          {rooms.map((room) => (
            <RoomPanel
              key={room.doctor.id}
              room={room}
              timezone={clinic.timezone}
              asOf={query.dataUpdatedAt}
            />
          ))}
        </ul>
      ) : (
        <p className="m-auto text-center text-[3.5em] font-semibold text-balance">
          <Bilingual
            en="No doctor is taking patients right now"
            hi="अभी कोई डॉक्टर मरीज़ नहीं देख रहे हैं"
          />
        </p>
      )}

      <footer className="flex h-[7em] items-center gap-[1.5em]">
        {lostAt === null ? (
          <JoinCode slug={clinic.slug} />
        ) : (
          <LostConnection time={formatTime(lostAt, clinic.timezone)} />
        )}
        {!sound.isOn && (
          <button
            type="button"
            onClick={start}
            className="ml-auto flex shrink-0 cursor-pointer items-center gap-[0.9em] rounded-[1.25em] border-[0.12em] border-white/30 px-[1.6em] py-[1.1em] hover:bg-white/10 focus-visible:outline-white"
          >
            <Maximize className="size-[1.9em]" aria-hidden="true" />
            <span className="text-[1.6em] font-semibold portrait:sr-only">
              Full screen with sound
            </span>
          </button>
        )}
      </footer>
    </Screen>
  );
}

/** Sizes are in `em` of a 1920 by 1080 screen, so a 4K TV shows the same picture, only sharper. */
function Screen({ children }: { children: ReactNode }) {
  return (
    <main className="flex h-dvh flex-col overflow-hidden bg-board px-[2.9em] py-[2.2em] text-[min(0.8333vw,1.4815vh)] text-white portrait:text-[min(1.4815vw,0.8333vh)]">
      {children}
    </main>
  );
}

function boardMessage(error: Error | null) {
  if (!error) return 'Opening the board';
  return error instanceof ApiError && error.status === 404
    ? "We can't find this clinic. Please check the link."
    : "We can't reach the server. Trying again.";
}

/** Up to three rooms side by side, then a second and a third row. A tall screen turns this around. */
function gridFor(count: number) {
  const down = count <= 3 ? 1 : count <= 8 ? 2 : 3;
  return { '--across': Math.ceil(count / down), '--down': down } as CSSProperties;
}

function Clock({ timezone }: { timezone: string }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1_000);
    return () => clearInterval(timer);
  }, []);

  return (
    <p className="pt-[0.1em] text-[4.9em] token-number whitespace-nowrap">
      {formatTime(now, timezone).replace(/\s?[ap]m$/i, '')}
    </p>
  );
}

function JoinCode({ slug }: { slug: string }) {
  return (
    <>
      <QRCodeSVG
        value={`${window.location.origin}/c/${slug}`}
        marginSize={2}
        className="size-[7em] shrink-0 rounded-[1em]"
        title="Code for taking a token"
      />
      <p className="min-w-0 text-[2.05em] leading-[1.3] font-semibold portrait:text-[1.5em]">
        Scan, take a token and wait outside. Your phone shows your turn.
        <span lang="hi" className="block font-medium text-board-ink">
          स्कैन करें, टोकन लें और बाहर इंतज़ार करें। आपकी बारी फ़ोन पर दिखेगी।
        </span>
      </p>
    </>
  );
}

/** Old numbers look just like new ones, so the TV has to say when it is behind. */
function LostConnection({ time }: { time: string }) {
  return (
    <div
      role="alert"
      className="flex h-full min-w-0 items-center gap-[1.6em] rounded-[1.5em] bg-white px-[2em] text-board"
    >
      <WifiOff className="size-[3.4em] shrink-0" aria-hidden="true" />
      <p className="text-[2.05em] leading-[1.3] font-semibold portrait:text-[1.4em]">
        Not connected. These numbers are from {time}. Please ask at the desk.
        <span lang="hi" className="block font-medium">
          कनेक्शन नहीं है। ये नंबर {time} के हैं। कृपया डेस्क पर पूछें।
        </span>
      </p>
    </div>
  );
}
