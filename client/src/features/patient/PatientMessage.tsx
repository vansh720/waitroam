import type { ReactNode } from 'react';
import { Button } from '@/components/Button';
import { errorText, useLanguage } from '@/i18n/language';
import { ApiError } from '@/lib/api';
import { PatientPage } from './PatientPage';

type PatientMessageProps = {
  title: string;
  text: string;
  clinic?: string;
  children?: ReactNode;
};

/** A page with one message, for everything outside the normal flow. */
export function PatientMessage({ title, text, clinic, children }: PatientMessageProps) {
  return (
    <PatientPage tone="plain" title={clinic}>
      <h1 className="mt-12 text-5xl leading-none font-bold tracking-tight text-balance">{title}</h1>
      <p className="mt-4 text-lg text-mute">{text}</p>
      <div className="mt-auto flex flex-col gap-2.5 pt-10">{children}</div>
    </PatientPage>
  );
}

export function PatientLoading() {
  const { t } = useLanguage();
  return (
    <PatientPage tone="wait">
      <p role="status" className="m-auto text-lg font-semibold">
        {t.loading}
      </p>
    </PatientPage>
  );
}

type LoadErrorProps = {
  error: unknown;
  /** Shown when the link itself is wrong, where trying again would not help. */
  notFound: { title: string; text: string };
  onRetry: () => void;
  busy: boolean;
};

export function LoadError({ error, notFound, onRetry, busy }: LoadErrorProps) {
  const { t } = useLanguage();

  if (error instanceof ApiError && error.status === 404) return <PatientMessage {...notFound} />;
  return (
    <PatientMessage title={t.errors.loadTitle} text={errorText(error, t)}>
      <Button onClick={onRetry} busy={busy}>
        {t.tryAgain}
      </Button>
    </PatientMessage>
  );
}
