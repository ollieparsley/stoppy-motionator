import type { OnionConfig } from '../types';

export interface OnionLayer {
  /** Index of the frame to render as an overlay. */
  frameIndex: number;
  /** Computed opacity for this layer (closer frames are more opaque). */
  opacity: number;
  /** Direction relative to the current frame. */
  direction: 'past' | 'future';
  /** Suggested tint colour when tinting is enabled (else undefined). */
  tint?: string;
}

export const PAST_TINT = '#FF6B47'; // coral — past
export const FUTURE_TINT = '#3B82F6'; // blue — future

/**
 * Resolve which neighbouring frames should be drawn as onion-skin overlays for
 * the frame at `currentIndex`, and at what opacity/tint. Layers closer to the
 * current frame are rendered more opaque so depth reads naturally.
 */
export function onionLayers(
  currentIndex: number,
  frameCount: number,
  config: OnionConfig,
): OnionLayer[] {
  if (!config.enabled || frameCount <= 1) return [];
  const layers: OnionLayer[] = [];

  for (let step = 1; step <= config.prevFrames; step++) {
    const idx = currentIndex - step;
    if (idx < 0) break;
    layers.push({
      frameIndex: idx,
      opacity: layerOpacity(config.opacity, step, config.prevFrames),
      direction: 'past',
      tint: config.tint ? PAST_TINT : undefined,
    });
  }

  for (let step = 1; step <= config.nextFrames; step++) {
    const idx = currentIndex + step;
    if (idx > frameCount - 1) break;
    layers.push({
      frameIndex: idx,
      opacity: layerOpacity(config.opacity, step, config.nextFrames),
      direction: 'future',
      tint: config.tint ? FUTURE_TINT : undefined,
    });
  }

  return layers;
}

/** Fade further-away layers: the nth of `total` steps scales the base opacity. */
function layerOpacity(base: number, step: number, total: number): number {
  const clampedBase = Math.min(1, Math.max(0, base));
  const falloff = (total - step + 1) / total;
  return Math.round(clampedBase * falloff * 100) / 100;
}
