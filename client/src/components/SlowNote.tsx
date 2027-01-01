import { en } from '@/i18n/en';
import { hi } from '@/i18n/hi';
import { useIsSlow } from '@/lib/slow';

/** Says why nothing happens yet. It sits above every page, so it takes the language from there. */
export function SlowNote() {
  const isSlow = useIsSlow();
  const { slow } = document.documentElement.lang === 'hi' ? hi : en;

  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 print:hidden">
      {isSlow && (
        <p className="mx-auto w-fit max-w-md rounded-2xl bg-ink px-5 py-3.5 text-center font-medium text-card shadow-lg">
          {slow}
        </p>
      )}
    </div>
  );
}
