import type { ReactNode } from 'react';

/**
 * A paper token slip. Use TicketTear for the dotted line with its two notches.
 * It is a size container, so large text inside can use cqi units to fit small phones.
 */
export function Ticket({ children }: { children: ReactNode }) {
  return (
    <div className="@container animate-rise overflow-hidden rounded-3xl bg-paper p-6 text-paper-ink">
      {children}
    </div>
  );
}

export function TicketTear() {
  const notch =
    'absolute -top-[13px] size-[26px] rounded-full bg-(--page) transition-colors duration-500';
  return (
    <div className="relative my-5 border-t-2 border-dashed border-paper-line" aria-hidden="true">
      <span className={`${notch} -left-[37px]`} />
      <span className={`${notch} -right-[37px]`} />
    </div>
  );
}
