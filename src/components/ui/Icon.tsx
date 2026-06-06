interface IconProps {
  name: string;
  className?: string;
  /** Decorative icons are hidden from assistive tech; provide a label to expose. */
  label?: string;
  filled?: boolean;
}

/**
 * Material Symbols icon. Decorative by default (aria-hidden); pass `label` to
 * announce it to screen readers.
 */
export function Icon({ name, className = '', label, filled }: IconProps) {
  return (
    <span
      className={`material-symbols-outlined select-none ${className}`}
      style={filled ? { fontVariationSettings: "'FILL' 1" } : undefined}
      aria-hidden={label ? undefined : true}
      role={label ? 'img' : undefined}
      aria-label={label}
    >
      {name}
    </span>
  );
}
