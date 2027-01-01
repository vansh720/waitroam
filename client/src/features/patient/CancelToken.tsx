import { useRef } from 'react';
import { Button } from '@/components/Button';
import { errorText, useLanguage } from '@/i18n/language';
import { useTokenAction } from './patient';

/** Cancelling cannot be undone, so it asks first. */
export function CancelToken({ publicId, code }: { publicId: string; code: string }) {
  const { t } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useTokenAction(publicId, 'cancel');

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="min-h-11 cursor-pointer font-semibold underline underline-offset-4 focus-visible:outline-current"
      >
        {t.token.cancel}
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="cancel-title"
        className="m-auto w-[calc(100%-2.5rem)] max-w-sm rounded-3xl bg-card p-6 text-ink backdrop:bg-black/60"
      >
        <h2 id="cancel-title" className="text-2xl font-bold tracking-tight">
          {t.cancel.title(code)}
        </h2>
        <p className="mt-1.5 text-lg text-mute">{t.cancel.text}</p>
        {cancel.isError && (
          <p role="alert" className="mt-3 font-medium text-danger">
            {errorText(cancel.error, t)}
          </p>
        )}
        <div className="mt-6 flex flex-col gap-2.5">
          <Button onClick={() => dialog.current?.close()}>{t.cancel.keep}</Button>
          <Button variant="outline" busy={cancel.isPending} onClick={() => cancel.mutate()}>
            {t.cancel.confirm}
          </Button>
        </div>
      </dialog>
    </>
  );
}
