import { X } from 'lucide-react';
import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';

type DialogProps = {
  title: string;
  onClose: () => void;
  /** Adds a close button with this label in the corner. */
  closeLabel?: string;
  children: ReactNode;
};

/** A box on top of the page. It is open for as long as it is rendered. */
export function Dialog({ title, onClose, closeLabel, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement;
    dialog?.showModal();

    return () => {
      // Closing it before it is removed lets the browser put the focus back where it was.
      dialog?.close();
      // After a mouse click Chrome moves the focus back but not the text cursor, so typing goes
      // nowhere. Focusing the field again brings the cursor too.
      if (opener instanceof HTMLElement) {
        opener.blur();
        opener.focus();
      }
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto w-[calc(100%-2.5rem)] max-w-sm rounded-3xl bg-card p-6 text-ink backdrop:bg-black/60"
    >
      <h2
        id={titleId}
        className={`text-2xl font-bold tracking-tight wrap-anywhere ${closeLabel ? 'pr-10' : ''}`}
      >
        {title}
      </h2>
      {children}
      {/* Comes last, so the main action gets the focus when the box opens. */}
      {closeLabel && (
        <button
          type="button"
          onClick={onClose}
          aria-label={closeLabel}
          className="absolute top-4 right-4 grid size-11 cursor-pointer place-items-center rounded-xl hover:bg-field"
        >
          <X className="size-6" aria-hidden="true" />
        </button>
      )}
    </dialog>
  );
}
