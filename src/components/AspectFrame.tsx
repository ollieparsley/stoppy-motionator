import type { ReactNode } from 'react';
import type { AspectRatio } from '../types';

const RATIO_CLASS: Record<AspectRatio, string> = {
  '1:1': 'aspect-square',
  '9:16': 'aspect-[9/16]',
  '16:9': 'aspect-video',
};

interface AspectFrameProps {
  aspect: AspectRatio;
  children: ReactNode;
  className?: string;
}

/** Letterboxes its children to the project aspect ratio against a black field. */
export function AspectFrame({
  aspect,
  children,
  className = '',
}: AspectFrameProps) {
  return (
    <div className="flex h-full w-full items-center justify-center bg-black">
      <div
        className={`relative max-h-full max-w-full overflow-hidden ${RATIO_CLASS[aspect]} ${className}`}
        style={{
          height: aspect === '16:9' ? 'auto' : '100%',
          width: aspect === '16:9' ? '100%' : 'auto',
        }}
        data-testid="aspect-frame"
      >
        {children}
      </div>
    </div>
  );
}
