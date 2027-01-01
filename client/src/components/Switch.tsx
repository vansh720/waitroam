import type { ReactNode } from 'react';

type SwitchProps = {
  label: string;
  hint: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
};

export function Switch({ label, hint, checked, onChange }: SwitchProps) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4">
      <span className="leading-snug">
        <span className="block font-semibold">{label}</span>
        <span className="text-mute">{hint}</span>
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="relative h-7.5 w-12.5 shrink-0 cursor-pointer appearance-none rounded-full bg-mute/40 transition-colors before:absolute before:top-0.75 before:left-0.75 before:size-6 before:rounded-full before:bg-white before:transition-transform checked:bg-wait checked:before:translate-x-5"
      />
    </label>
  );
}
