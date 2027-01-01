import { useId } from 'react';

type LogoProps = { className?: string };

/** The mark takes the text colour. The arrow is cut out, so it works on any background. */
export function Logo({ className = '' }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark className="size-9" />
      <span className="pt-1 text-2xl font-bold tracking-tight">Waitroam</span>
    </span>
  );
}

export function LogoMark({ className = '' }: LogoProps) {
  // Its own id for each logo: on paper the first one on the page is hidden, and its mask with it.
  const maskId = useId();

  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <mask id={maskId}>
        <rect width="32" height="32" fill="#fff" />
        <path
          d="M12 10.5 18 16l-6 5.5M21.5 10.5v11"
          fill="none"
          stroke="#000"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </mask>
      <path
        mask={`url(#${maskId})`}
        className="fill-current"
        d="M7 3h18a5 5 0 0 1 5 5v4.5a3.5 3.5 0 0 0 0 7V24a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5v-4.5a3.5 3.5 0 0 0 0-7V8a5 5 0 0 1 5-5z"
      />
    </svg>
  );
}
