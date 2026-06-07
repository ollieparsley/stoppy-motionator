import { ASPECT_DIMENSIONS, type AspectRatio } from '../types';

export interface CropRect {
  sx: number;
  sy: number;
  sWidth: number;
  sHeight: number;
}

/** Target numeric ratio (width / height) for an aspect ratio. */
export function aspectValue(aspect: AspectRatio): number {
  const { w, h } = ASPECT_DIMENSIONS[aspect];
  return w / h;
}

/**
 * Compute a centered crop rectangle over a source of `sourceW`×`sourceH` that
 * matches the target aspect ratio (center-crop / "cover" behaviour). Used to
 * mask the camera feed and grab frames to the locked project ratio.
 */
export function coverCrop(
  sourceW: number,
  sourceH: number,
  aspect: AspectRatio,
): CropRect {
  if (sourceW <= 0 || sourceH <= 0) {
    return { sx: 0, sy: 0, sWidth: 0, sHeight: 0 };
  }
  const target = aspectValue(aspect);
  const sourceRatio = sourceW / sourceH;

  if (sourceRatio > target) {
    // Source is too wide — crop the sides.
    const sWidth = sourceH * target;
    return { sx: (sourceW - sWidth) / 2, sy: 0, sWidth, sHeight: sourceH };
  }
  // Source is too tall — crop top/bottom.
  const sHeight = sourceW / target;
  return { sx: 0, sy: (sourceH - sHeight) / 2, sWidth: sourceW, sHeight };
}

/** A point of interest in the camera's native frame, normalized to 0..1. */
export interface NormalizedPoint {
  x: number;
  y: number;
}

/**
 * Map a tap at normalized position (`nx`, `ny`, 0..1) within the displayed,
 * `object-cover` preview to a point in the camera's native frame, normalized to
 * 0..1 — the coordinate space `pointsOfInterest` expects. The preview shows only
 * the centered cover-crop of the native source for `aspect`, so the tap must be
 * remapped through that crop rect. Inputs are clamped so an edge tap or a stream
 * without dimensions can't produce an out-of-range constraint.
 */
export function pointOfInterest(
  nx: number,
  ny: number,
  sourceW: number,
  sourceH: number,
  aspect: AspectRatio,
): NormalizedPoint {
  if (sourceW <= 0 || sourceH <= 0) return { x: 0.5, y: 0.5 };
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  const crop = coverCrop(sourceW, sourceH, aspect);
  return {
    x: clamp((crop.sx + clamp(nx) * crop.sWidth) / sourceW),
    y: clamp((crop.sy + clamp(ny) * crop.sHeight) / sourceH),
  };
}
