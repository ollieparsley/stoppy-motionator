interface Segment<T extends string> {
  value: T;
  label: string;
  icon?: string;
}

interface SegmentedControlProps<T extends string> {
  segments: Segment<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
}

import { Icon } from './Icon';

/** Pill segmented control used for the Capture/Playback toggle and theme picker. */
export function SegmentedControl<T extends string>({
  segments,
  value,
  onChange,
  ariaLabel,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="inline-flex rounded-full bg-surface-variant p-1"
    >
      {segments.map((segment) => {
        const selected = segment.value === value;
        return (
          <button
            key={segment.value}
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(segment.value)}
            className={[
              'inline-flex min-h-touch items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
              selected
                ? 'bg-brand-500 text-white shadow-sm'
                : 'text-on-surface-muted hover:text-on-surface',
            ].join(' ')}
          >
            {segment.icon && <Icon name={segment.icon} className="text-lg" />}
            {segment.label}
          </button>
        );
      })}
    </div>
  );
}
