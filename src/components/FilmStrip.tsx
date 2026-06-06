import { Icon } from './ui/Icon';
import type { Frame } from '../types';

interface FilmStripProps {
  frames: Frame[];
  frameUrls: Record<string, string>;
  currentIndex: number;
  selection: Set<string>;
  selecting: boolean;
  onSelectFrame: (index: number) => void;
  onToggleSelect: (id: string) => void;
}

/** Horizontal, scrollable thumbnail strip of all captured frames. */
export function FilmStrip({
  frames,
  frameUrls,
  currentIndex,
  selection,
  selecting,
  onSelectFrame,
  onToggleSelect,
}: FilmStripProps) {
  if (frames.length === 0) {
    return (
      <div className="flex h-20 items-center justify-center rounded-xl bg-surface-variant text-sm text-on-surface-muted">
        <Icon name="add_a_photo" className="mr-2" /> No frames yet — tap the
        shutter
      </div>
    );
  }

  return (
    <div
      className="flex gap-2 overflow-x-auto pb-1"
      role="list"
      aria-label="Captured frames"
    >
      {frames.map((frame, index) => {
        const isCurrent = index === currentIndex;
        const isSelected = selection.has(frame.id);
        return (
          <button
            key={frame.id}
            role="listitem"
            aria-label={`Frame ${index + 1}${isCurrent ? ', current' : ''}`}
            aria-current={isCurrent}
            onClick={() =>
              selecting ? onToggleSelect(frame.id) : onSelectFrame(index)
            }
            className={`relative h-20 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition-colors ${
              isCurrent ? 'border-brand-500' : 'border-transparent'
            }`}
          >
            {frameUrls[frame.id] ? (
              <img
                src={frameUrls[frame.id]}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center bg-surface-variant text-xs text-on-surface-muted">
                {index + 1}
              </span>
            )}
            {selecting && (
              <span
                className={`absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                  isSelected
                    ? 'border-brand-500 bg-brand-500 text-white'
                    : 'border-white bg-black/30'
                }`}
              >
                {isSelected && <Icon name="check" className="text-sm" />}
              </span>
            )}
            <span className="absolute bottom-0 left-0 bg-black/50 px-1 text-[10px] text-white">
              {index + 1}
            </span>
          </button>
        );
      })}
    </div>
  );
}
