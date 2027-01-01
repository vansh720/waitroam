type LogoProps = { className?: string };

export function Logo({ className = '' }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 32 32" className="size-9" aria-hidden="true">
        <path
          className="fill-current"
          d="M7 3h18a5 5 0 0 1 5 5v4.5a3.5 3.5 0 0 0 0 7V24a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5v-4.5a3.5 3.5 0 0 0 0-7V8a5 5 0 0 1 5-5z"
        />
        <path
          className="stroke-wait"
          d="M12 10.5 18 16l-6 5.5M21.5 10.5v11"
          fill="none"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="pt-1 text-2xl font-bold tracking-tight">Waitroam</span>
    </span>
  );
}
