import { Timer } from 'lucide-react';
import { useEffect, useState } from 'react';

type VisitTimerProps = {
  /** How long the visit had taken when the page last heard from the server. */
  seconds: number;
  asOf: number;
};

/** Counts from the server's number, so a wrong clock on this device does not matter. */
export function VisitTimer({ seconds, asOf }: VisitTimerProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const total = seconds + Math.max(0, Math.floor((now - asOf) / 1000));
  const two = (value: number) => String(value).padStart(2, '0');

  return (
    <p role="timer" aria-label="Length of this visit" className="flex items-center gap-2">
      <Timer className="size-6" aria-hidden="true" />
      <span className="pt-0.5 tabular-nums">
        {two(Math.floor(total / 60))}:{two(total % 60)}
      </span>
    </p>
  );
}
