import { BellRing, ScanLine, Ticket } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { LogoMark } from '@/components/Logo';

export type PosterInk = 'colour' | 'light';

const steps = [
  { Icon: ScanLine, english: 'Scan this code', hindi: 'यह कोड स्कैन करें' },
  { Icon: Ticket, english: 'Get your token', hindi: 'अपना टोकन लें' },
  { Icon: BellRing, english: 'We alert you', hindi: 'हम आपको बताएंगे' },
];

type PosterProps = { clinic: { name: string; slug: string }; ink: PosterInk };

/**
 * An A4 sheet for the entrance. Everything is sized in `em`, which is a hundredth of its width, so
 * the preview and the paper look the same. It keeps its colours in dark mode.
 */
export function Poster({ clinic, ink }: PosterProps) {
  const link = `${window.location.host}/c/${clinic.slug}`;
  const isLight = ink === 'light';

  return (
    <div className="[container-type:inline-size]">
      <article
        className={`flex aspect-[210/297] w-full flex-col overflow-hidden p-[6.5em] text-[1cqw] leading-tight [print-color-adjust:exact] ${isLight ? 'bg-white text-paper-ink' : 'bg-[#2f4bff] text-white'}`}
      >
        <header className="flex items-center justify-between gap-[3em]">
          <h2 className="line-clamp-2 text-[4.4em] font-bold">{clinic.name}</h2>
          <span
            className={`flex items-center gap-[0.35em] text-[2.4em] font-bold ${isLight ? 'text-[#2f4bff]' : ''}`}
          >
            <LogoMark className="size-[1.5em]" />
            Waitroam
          </span>
        </header>

        <p className="mt-[0.55em] text-[9.4em] leading-[1.03] font-extrabold tracking-tight">
          Scan. Go.
          <br />
          Come back on time.
        </p>
        <p lang="hi" className="mt-[0.6em] text-[4.2em]">
          स्कैन करें, टोकन लें, बारी आने पर लौटें।
        </p>

        <div
          className={`mt-[5em] flex flex-1 flex-col rounded-[3.4em] bg-white text-paper-ink ${isLight ? 'border-[0.35em] border-paper-ink' : ''}`}
        >
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[2em]">
            <QRCodeSVG
              value={`${window.location.protocol}//${link}`}
              level="M"
              className="size-[44em]"
              fgColor="#10183a"
              title={`Code for ${clinic.name}`}
            />
            <p className="text-[2.2em] text-paper-mute">{link}</p>
          </div>

          <div
            className="relative border-t-[0.2em] border-dashed border-paper-line"
            aria-hidden="true"
          >
            {!isLight &&
              ['-left-[1.6em]', '-right-[1.6em]'].map((side) => (
                <span
                  key={side}
                  className={`absolute -top-[1.7em] size-[3.2em] rounded-full bg-[#2f4bff] ${side}`}
                />
              ))}
          </div>

          <ol className="grid grid-cols-3 gap-[3em] p-[4em]">
            {steps.map(({ Icon, english, hindi }) => (
              <li key={english}>
                <Icon
                  className="size-[4.6em] text-[#2f4bff]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <p className="mt-[0.7em] text-[2.5em] font-bold whitespace-nowrap">{english}</p>
                <p lang="hi" className="text-[2.3em] whitespace-nowrap text-paper-mute">
                  {hindi}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </article>
    </div>
  );
}
