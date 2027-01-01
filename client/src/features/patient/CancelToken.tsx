import { useState } from 'react';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { errorText, useLanguage } from '@/i18n/language';
import { useTokenAction } from './patient';

/** Cancelling cannot be undone, so it asks first. */
export function CancelToken({ publicId, code }: { publicId: string; code: string }) {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const cancel = useTokenAction(publicId, 'cancel');

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="min-h-11 cursor-pointer font-semibold underline underline-offset-4 focus-visible:outline-current"
      >
        {t.token.cancel}
      </button>

      {isOpen && (
        <Dialog title={t.cancel.title(code)} onClose={() => setIsOpen(false)}>
          <p className="mt-1.5 text-lg text-mute">{t.cancel.text}</p>
          {cancel.isError && (
            <p role="alert" className="mt-3 font-medium text-danger">
              {errorText(cancel.error, t)}
            </p>
          )}
          <div className="mt-6 flex flex-col gap-2.5">
            <Button onClick={() => setIsOpen(false)}>{t.cancel.keep}</Button>
            <Button variant="outline" busy={cancel.isPending} onClick={() => cancel.mutate()}>
              {t.cancel.confirm}
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}
