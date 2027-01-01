import { EllipsisVertical } from 'lucide-react';
import { Badge } from '@/components/Badge';
import { formatTime } from '@/lib/format';
import type { WaitingToken } from './queues';
import { SOURCES } from './sources';

type TokenRowProps = {
  token: WaitingToken;
  timezone: string;
  isNext: boolean;
  onOptions: () => void;
};

export function TokenRow({ token, timezone, isNext, onOptions }: TokenRowProps) {
  const source = SOURCES[token.source];

  return (
    <li
      className={`flex min-h-14 items-center gap-2 pl-3 @sm:gap-3 ${
        isNext ? 'rounded-2xl bg-soon-soft' : 'border-b border-line'
      }`}
    >
      <span
        className={`w-13 shrink-0 pt-1 text-2xl token-number whitespace-nowrap @sm:w-15 ${isNext ? 'text-soon-ink' : ''}`}
      >
        {token.code}
      </span>
      <span className="line-clamp-2 min-w-0 flex-1 pt-0.5 text-lg leading-tight font-semibold wrap-anywhere">
        {token.patientName}
      </span>
      {token.priority ? (
        <Badge tone="red">Priority</Badge>
      ) : (
        <Badge tone={source.tone} className="hidden @md:block">
          {source.label}
        </Badge>
      )}
      <time
        dateTime={token.expectedAt}
        className={`shrink-0 pt-0.5 tabular-nums ${isNext ? 'font-bold' : 'text-mute'}`}
      >
        {formatTime(token.expectedAt, timezone)}
      </time>
      <button
        type="button"
        onClick={onOptions}
        aria-label={`Options for ${token.code}`}
        className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl text-mute hover:text-ink"
      >
        <EllipsisVertical className="size-5" aria-hidden="true" />
      </button>
    </li>
  );
}
