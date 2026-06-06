import { useEffect, useRef, type ReactNode } from 'react';

interface ModalProps {
  open: boolean;
  onClose?: () => void;
  title: string;
  children: ReactNode;
  /** When false, the scrim does not dismiss (interrupting modal, PRD §13). */
  dismissOnScrim?: boolean;
}

/** Centered modal dialog with a scrim. Interrupts the current screen. */
export function Modal({
  open,
  onClose,
  title,
  children,
  dismissOnScrim = false,
}: ModalProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) ref.current?.focus();
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        aria-hidden="true"
        data-testid="modal-scrim"
        onClick={() => dismissOnScrim && onClose?.()}
      />
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative w-full max-w-sm animate-[fadeInUp_0.3s_ease-out] rounded-3xl bg-surface-container p-6 text-center shadow-2xl focus:outline-none"
      >
        {children}
      </div>
    </div>
  );
}
