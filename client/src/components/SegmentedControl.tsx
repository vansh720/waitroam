import { useId } from 'react';

type SegmentedControlProps<Value extends string> = {
  /** Says what is being chosen. Only screen readers need it. */
  label: string;
  options: { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
};

/** A choice between a few short options, all visible at once. */
export function SegmentedControl<Value extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedControlProps<Value>) {
  const name = useId();

  return (
    <fieldset className="flex rounded-2xl border border-line bg-card p-1">
      <legend className="sr-only">{label}</legend>
      {options.map((option) => (
        <label
          key={option.value}
          className="inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-xl px-4 pt-0.5 font-semibold whitespace-nowrap text-mute transition-colors has-checked:bg-wait has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-wait"
        >
          <input
            type="radio"
            name={name}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
            className="sr-only"
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}
