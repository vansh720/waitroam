import type { ComponentProps } from 'react';

const variants = {
  primary: 'bg-wait text-white hover:brightness-110',
  outline: 'border-line bg-card hover:bg-field border-[1.5px]',
};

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
      className={`inline-flex min-h-12 cursor-pointer items-center justify-center gap-2.5 rounded-xl px-5 pt-0.5 text-lg font-semibold whitespace-nowrap transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
