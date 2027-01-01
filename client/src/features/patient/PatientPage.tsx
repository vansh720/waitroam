import type { ReactNode } from 'react';
import { useLanguage } from '@/i18n/language';

const tones = {
  wait: 'page-wait',
  soon: 'page-soon',
  now: 'page-now',
  plain: 'page-plain',
};

type PatientPageProps = {
  tone: keyof typeof tones;
  title?: string;
  subtitle?: string;
  children: ReactNode;
};

/** A phone-width column on a page whose colour tells the patient what to do. */
export function PatientPage({ tone, title, subtitle, children }: PatientPageProps) {
  return (
    <main className={`${tones[tone]} min-h-dvh transition-colors duration-500`}>
      <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-6 pb-6">
        <header className="flex min-h-11 items-center justify-between gap-4">
          <div className="leading-snug">
            {title && <p className="text-lg font-semibold">{title}</p>}
            {subtitle && <p className="opacity-85">{subtitle}</p>}
          </div>
          <LanguageButton plain={tone === 'plain'} />
        </header>
        {children}
      </div>
    </main>
  );
}

export function LanguageButton({ plain = false }: { plain?: boolean }) {
  const { t, toggle } = useLanguage();
  return (
    <button
      type="button"
      onClick={toggle}
      className={`min-h-11 shrink-0 cursor-pointer rounded-xl px-4 pt-0.5 font-semibold focus-visible:outline-current ${plain ? 'border border-line bg-card' : 'bg-white/20'}`}
    >
      {t.otherLanguage}
    </button>
  );
}
