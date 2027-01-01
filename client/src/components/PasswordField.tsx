import { Eye, EyeOff } from 'lucide-react';
import { useState, type ComponentProps } from 'react';
import { TextField } from './TextField';

type PasswordFieldProps = ComponentProps<typeof TextField> & {
  /** For a password that somebody makes up for another person. */
  startVisible?: boolean;
};

export function PasswordField({ startVisible = false, ...props }: PasswordFieldProps) {
  const [isVisible, setIsVisible] = useState(startVisible);

  return (
    <TextField
      {...props}
      type={isVisible ? 'text' : 'password'}
      action={
        <button
          type="button"
          onClick={() => setIsVisible((visible) => !visible)}
          aria-label={isVisible ? 'Hide password' : 'Show password'}
          className="grid size-11 cursor-pointer place-items-center rounded-lg text-mute hover:text-ink"
        >
          {isVisible ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
        </button>
      }
    />
  );
}
