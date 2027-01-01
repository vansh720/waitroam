import { createContext, use, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ApiError } from '@/lib/api';
import { storage } from '@/lib/storage';
import { en, type Dictionary } from './en';
import { hi } from './hi';

const dictionaries = { en, hi };
type Language = keyof typeof dictionaries;

type LanguageValue = {
  t: Dictionary;
  toggle: () => void;
  /** A time of day at the clinic, such as 11:20 am. */
  formatTime: (date: string | number, timezone: string) => string;
};

const LanguageContext = createContext<LanguageValue | null>(null);

function firstLanguage(): Language {
  const saved = storage.get('language');
  if (saved === 'en' || saved === 'hi') return saved;
  return navigator.language.startsWith('hi') ? 'hi' : 'en';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState(firstLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
    return () => {
      document.documentElement.lang = 'en';
    };
  }, [language]);

  const value = useMemo<LanguageValue>(
    () => ({
      t: dictionaries[language],
      toggle: () => {
        const other = language === 'en' ? 'hi' : 'en';
        storage.set('language', other);
        setLanguage(other);
      },
      formatTime: (date, timezone) =>
        new Intl.DateTimeFormat(`${language}-IN`, {
          hour: 'numeric',
          minute: '2-digit',
          timeZone: timezone,
        }).format(new Date(date)),
    }),
    [language],
  );

  return <LanguageContext value={value}>{children}</LanguageContext>;
}

export function useLanguage() {
  const value = use(LanguageContext);
  if (!value) throw new Error('useLanguage needs a LanguageProvider above it');
  return value;
}

/** The server answers in English, so its error codes are turned into the patient's language. */
export function errorText(error: unknown, { errors }: Dictionary) {
  if (!(error instanceof ApiError)) return errors.network;
  return error.code in errors ? errors[error.code as keyof typeof errors] : errors.other;
}
