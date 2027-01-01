import { useId, type ComponentProps, type ReactNode } from 'react';

type TextFieldProps = ComponentProps<'input'> & {
  label: string;
  /** A short help text, hidden while there is an error. */
  hint?: string;
  error?: string;
  /** Sits inside the field on the right, such as a show password button. */
  action?: ReactNode;
};

export function TextField({
  label,
  hint,
  error,
  action,
  className = '',
  ...props
}: TextFieldProps) {
  const id = useId();
  const noteId = `${id}-note`;
  const note = error ?? hint;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={note ? noteId : undefined}
          className={`h-13 w-full rounded-xl border-[1.5px] border-line bg-field px-4 pt-0.5 text-lg outline-none focus:border-wait focus:ring-4 focus:ring-wait-soft aria-invalid:border-danger ${action ? 'pr-14' : ''} ${className}`}
          {...props}
        />
        {action && <div className="absolute inset-y-0 right-1 flex items-center">{action}</div>}
      </div>
      {note && (
        <p id={noteId} className={`mt-1.5 ${error ? 'font-medium text-danger' : 'text-mute'}`}>
          {note}
        </p>
      )}
    </div>
  );
}
