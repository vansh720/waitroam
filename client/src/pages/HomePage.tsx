import { Download } from 'lucide-react';
import { Link } from 'react-router';
import { Logo } from '@/components/Logo';
import { ServerStatus } from '@/components/ServerStatus';
import { useInstall } from '@/lib/pwa';

const steps = [
  { label: 'Go in', token: 'A-20', className: 'bg-now text-now-deep' },
  { label: 'Almost', token: 'A-21', className: 'bg-soon text-soon-deep' },
  { label: 'Wait', token: 'A-22', className: 'bg-paper text-paper-ink' },
];

const action =
  'inline-flex min-h-12 items-center gap-2.5 rounded-xl px-5 pt-0.5 text-lg font-semibold focus-visible:outline-white';

export function HomePage() {
  const install = useInstall();

  return (
    <main className="flex min-h-dvh flex-col gap-4 p-4 sm:p-6">
      <section className="flex flex-1 flex-col rounded-3xl bg-wait p-6 text-white sm:p-12">
        <div className="flex items-center justify-between gap-4">
          <Logo />
          <Link
            to="/login"
            className="inline-flex min-h-11 items-center rounded-xl bg-white/15 px-4 pt-0.5 font-semibold transition-colors hover:bg-white/25 focus-visible:outline-white"
          >
            Staff sign in
          </Link>
        </div>

        <h1 className="mt-14 max-w-3xl text-5xl leading-[0.98] font-extrabold tracking-tight text-balance sm:text-7xl lg:text-8xl">
          Nobody likes a waiting room.
        </h1>
        <p className="mt-5 max-w-lg text-lg sm:text-xl">
          Scan the code at your clinic, take a token, and wait wherever you like.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link to="/start" className={`${action} bg-white text-[#10183a]`}>
            Set up your clinic
          </Link>
          {install && (
            <button
              type="button"
              onClick={install}
              className={`${action} cursor-pointer border-[1.5px] border-white/60`}
            >
              <Download className="size-5" aria-hidden="true" />
              Install the app
            </button>
          )}
        </div>

        <ul className="mt-auto grid grid-cols-3 gap-3 pt-14 sm:gap-4">
          {steps.map((step) => (
            <li key={step.token} className={`rounded-2xl p-4 sm:p-6 ${step.className}`}>
              <span className="font-semibold">{step.label}</span>
              <span className="mt-7 block text-4xl token-number sm:mt-10 sm:text-7xl lg:mt-14 lg:text-9xl">
                {step.token}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <footer className="px-2">
        <ServerStatus />
      </footer>
    </main>
  );
}
