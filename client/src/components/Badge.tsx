import type { ReactNode } from 'react';

const tones = {
  plain: 'bg-field text-mute',
  blue: 'bg-wait-soft text-wait-ink',
  red: 'bg-danger-soft text-danger',
};

type BadgeProps = { tone?: keyof typeof tones; className?: string; children: ReactNode };

export function Badge({ tone = 'plain', className = '', children }: BadgeProps) {
  return (
    <span
      className={`shrink-0 rounded-lg px-2.5 pt-1 pb-0.5 font-semibold whitespace-nowrap ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
