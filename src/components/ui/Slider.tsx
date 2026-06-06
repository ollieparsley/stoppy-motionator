import type { InputHTMLAttributes } from 'react';

interface SliderProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'onChange' | 'type'
> {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  label: string;
}

/** Themed range input with an accessible label. */
export function Slider({
  value,
  min,
  max,
  step = 1,
  onChange,
  label,
  className = '',
  ...props
}: SliderProps) {
  return (
    <input
      type="range"
      value={value}
      min={min}
      max={max}
      step={step}
      aria-label={label}
      onChange={(e) => onChange(Number(e.target.value))}
      className={[
        'h-2 w-full cursor-pointer appearance-none rounded-full bg-surface-variant accent-brand-500',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
        className,
      ].join(' ')}
      {...props}
    />
  );
}
