import type { ComponentProps } from 'react';

const variants = {
  primary: 'bg-wait text-white hover:brightness-110',
  outline: 'border-line bg-card hover:bg-field border-[1.5px]',
  danger: 'border-line bg-card text-danger hover:bg-danger-soft border-[1.5px]',
  /** For use on the green "in room now" colour. */
  now: 'bg-now-deep text-white hover:brightness-125 focus-visible:outline-now-deep',
  nowOutline:
    'border-now-deep text-now-deep hover:bg-now-deep/10 focus-visible:outline-now-deep border-[1.5px]',
};

/** For links that look like a button. */
export const buttonStyle = (variant: keyof typeof variants = 'primary') =>
  `inline-flex min-h-12 cursor-pointer items-center justify-center gap-2.5 rounded-xl px-5 pt-0.5 text-lg font-semibold whitespace-nowrap transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 [&_svg]:shrink-0 ${variants[variant]}`;

type ButtonProps = ComponentProps<'button'> & {
  variant?: keyof typeof variants;
  /** Shows that work is in progress and blocks a second click. */
  busy?: boolean;
};

export function Button({
  variant = 'primary',
  busy = false,
  className = '',
  type = 'button',
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || busy}
      aria-busy={busy}
      className={`${buttonStyle(variant)} ${className}`}
      {...props}
    />
  );
}
