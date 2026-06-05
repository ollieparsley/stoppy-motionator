interface ProgressBarProps {
  /** 0–1 fraction complete. */
  value: number;
  label?: string;
  className?: string;
}

/** Determinate progress bar used for export and storage indicators. */
export function ProgressBar({
  value,
  label,
  className = '',
}: ProgressBarProps) {
  const pct = Math.min(100, Math.max(0, value * 100));
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      aria-label={label}
      className={`h-2 w-full overflow-hidden rounded-full bg-surface-variant ${className}`}
    >
      <div
        className="h-full rounded-full bg-brand-500 transition-[width] duration-300"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
