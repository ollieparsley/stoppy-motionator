import type { ReactNode } from 'react';
import { aspectValue } from '../lib/crop';
import type { AspectRatio } from '../types';

interface AspectFrameProps {
  aspect: AspectRatio;
  children: ReactNode;
  className?: string;
}

/**
 * Letterboxes its children to the project aspect ratio against a black field.
 *
 * The inner box is sized so it is *exactly* the project aspect ratio and always
 * fits inside the container, in either orientation: width is the smaller of the
 * container's width and "what the container height allows" (`height * ratio`),
 * and `aspect-ratio` derives the height. This matters because the live camera
 * <video> and the onion-skin <img> both `object-cover` into this box — if the
 * box drifted off-aspect (the old `height:100%` + `max-width` approach did, e.g.
 * a 1:1 project rendering ~0.73:1), the two layers would crop the source
 * differently and the onion ghost would not line up with the live image (#9).
 */
export function AspectFrame({
  aspect,
  children,
  className = '',
}: AspectFrameProps) {
  const ratio = aspectValue(aspect);
  return (
    <div
      className="flex h-full w-full items-center justify-center bg-black"
      style={{ containerType: 'size' }}
    >
      <div
        className={`relative overflow-hidden ${className}`}
        style={{
          aspectRatio: String(ratio),
          width: `min(100cqw, calc(100cqh * ${ratio}))`,
        }}
        data-testid="aspect-frame"
      >
        {children}
      </div>
    </div>
  );
}
