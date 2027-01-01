import type { ReactNode } from 'react';

type CardProps = {
  title: string;
  subtitle?: string;
  /** Sits on the right of the title: a number, a legend or a button. */
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
};

export function Card({ title, subtitle, aside, className = '', children }: CardProps) {
  return (
    <section className={`rounded-3xl border border-line bg-card p-5 sm:p-6 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight">{title}</h2>
          {subtitle && <p className="text-mute">{subtitle}</p>}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}
