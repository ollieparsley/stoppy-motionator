import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Icon } from './Icon';

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: string;
  /** Required accessible label — icon buttons have no visible text. */
  label: string;
  active?: boolean;
  filled?: boolean;
}

/** Circular icon-only button meeting the 44dp minimum touch target. */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  function IconButton(
    { icon, label, active = false, filled, className = '', ...props },
    ref,
  ) {
    return (
      <button
        ref={ref}
        aria-label={label}
        aria-pressed={active}
        title={label}
        className={[
          'inline-flex h-11 w-11 items-center justify-center rounded-full',
          'transition-colors active:scale-95',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
          'disabled:cursor-not-allowed disabled:opacity-40',
          active
            ? 'bg-brand-500 text-white'
            : 'text-on-surface hover:bg-surface-variant',
          className,
        ].join(' ')}
        {...props}
      >
        <Icon name={icon} filled={filled || active} />
      </button>
    );
  },
);
