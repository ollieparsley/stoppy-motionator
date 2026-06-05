import { Modal } from '../components/ui/Modal';
import { Button } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { ProgressBar } from '../components/ui/ProgressBar';
import { formatBytes } from '../lib/format';
import {
  freeBytes,
  usedFraction,
  type StorageEstimate,
} from '../lib/storage-quota';

interface StorageWarningProps {
  open: boolean;
  estimate: StorageEstimate;
  onManage: () => void;
  onDismiss: () => void;
}

/** Amber heads-up modal when device storage runs low (PRD §13). */
export function StorageWarning({
  open,
  estimate,
  onManage,
  onDismiss,
}: StorageWarningProps) {
  const pct = Math.round(usedFraction(estimate) * 100);
  return (
    <Modal open={open} title="Running low on space">
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-500/20">
        <Icon name="warning" className="text-4xl text-amber-600" filled />
      </div>
      <h2 className="mb-2 text-xl font-bold">Running low on space</h2>
      <p className="mb-4 text-sm text-on-surface-muted">
        You have {formatBytes(freeBytes(estimate))} remaining. Delete old
        projects to free up space.
      </p>
      <div className="mb-6">
        <div className="mb-1 flex justify-between text-xs text-on-surface-muted">
          <span>Used</span>
          <span>{pct}%</span>
        </div>
        <ProgressBar value={usedFraction(estimate)} label="Storage used" />
      </div>
      <div className="flex flex-col gap-2">
        <Button fullWidth onClick={onManage}>
          Manage storage
        </Button>
        <Button variant="ghost" fullWidth onClick={onDismiss}>
          Dismiss
        </Button>
      </div>
    </Modal>
  );
}
