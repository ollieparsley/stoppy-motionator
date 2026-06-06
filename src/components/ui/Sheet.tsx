import { useEffect, useRef, type ReactNode } from 'react';
import { Icon } from './Icon';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** When false, the close affordances are disabled (e.g. export in progress). */
  dismissible?: boolean;
}

/** Half/three-quarter-height bottom sheet that slides up over the current screen. */
export function Sheet({
  open,
  onClose,
  title,
  children,
  dismissible = true,
}: SheetProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && dismissible) onClose();
    }
    document.addEventListener('keydown', onKey);
    ref.current?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [open, dismissible, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col justify-end"
      role="presentation"
    >
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={() => dismissible && onClose()}
        aria-hidden="true"
        data-testid="sheet-scrim"
      />
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative max-h-[85vh] w-full animate-[slideUp_0.25s_ease-out] overflow-y-auto rounded-t-3xl bg-surface-container pb-[env(safe-area-inset-bottom)] shadow-2xl focus:outline-none"
      >
        <div className="sticky top-0 z-10 bg-surface-container pt-3">
          <div className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-outline/50" />
          <div className="flex items-center justify-between px-5 pb-3">
            <h2 className="text-xl font-bold">{title}</h2>
            <button
              aria-label="Close"
              onClick={onClose}
              disabled={!dismissible}
              className="flex h-9 w-9 items-center justify-center rounded-full text-on-surface-muted hover:bg-surface-variant disabled:opacity-40"
            >
              <Icon name="close" />
            </button>
          </div>
        </div>
        <div className="px-5 pb-6">{children}</div>
      </div>
    </div>
  );
}
