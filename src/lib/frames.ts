import type { Frame } from '../types';

/** Re-assign contiguous `order` values (0..n-1) following array position. */
export function reindex(frames: Frame[]): Frame[] {
  return frames.map((frame, index) =>
    frame.order === index ? frame : { ...frame, order: index },
  );
}

/** Move the frame at `from` to `to`, returning a re-indexed array. */
export function moveFrame(frames: Frame[], from: number, to: number): Frame[] {
  if (
    from < 0 ||
    to < 0 ||
    from >= frames.length ||
    to >= frames.length ||
    from === to
  ) {
    return frames;
  }
  const next = [...frames];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return reindex(next);
}

/** Remove frames whose ids are in `ids`, returning a re-indexed array. */
export function removeFrames(frames: Frame[], ids: Set<string>): Frame[] {
  return reindex(frames.filter((f) => !ids.has(f.id)));
}

/** Insert `frame` at the end, giving it the next order value. */
export function appendFrame(frames: Frame[], frame: Frame): Frame[] {
  return reindex([...frames, frame]);
}

/**
 * Clamp a desired frame index to the valid range for the given count. Returns
 * 0 for an empty timeline.
 */
export function clampIndex(index: number, count: number): number {
  if (count <= 0) return 0;
  return Math.min(count - 1, Math.max(0, index));
}

/**
 * The display/export ordering of a timeline. With `reverse`, returns a
 * back-to-front copy (the stored array is never mutated); otherwise the array
 * is returned as-is. Single source of truth so playback and every export agree.
 */
export function orderFrames(frames: Frame[], reverse?: boolean): Frame[] {
  return reverse ? [...frames].reverse() : frames;
}
