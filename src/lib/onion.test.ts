import { describe, expect, it } from 'vitest';
import { FUTURE_TINT, PAST_TINT, onionLayers } from './onion';
import { DEFAULT_ONION, type OnionConfig } from '../types';

function config(overrides: Partial<OnionConfig> = {}): OnionConfig {
  return { ...DEFAULT_ONION, enabled: true, ...overrides };
}

describe('onionLayers', () => {
  it('returns nothing when disabled', () => {
    expect(onionLayers(2, 5, config({ enabled: false }))).toEqual([]);
  });
  it('returns nothing for a single frame', () => {
    expect(onionLayers(0, 1, config())).toEqual([]);
  });
  it('produces previous-frame layers', () => {
    const layers = onionLayers(3, 5, config({ prevFrames: 2, nextFrames: 0 }));
    expect(layers).toHaveLength(2);
    expect(layers[0]).toMatchObject({ frameIndex: 2, direction: 'past' });
    expect(layers[1]).toMatchObject({ frameIndex: 1, direction: 'past' });
  });
  it('produces next-frame layers', () => {
    const layers = onionLayers(1, 5, config({ prevFrames: 0, nextFrames: 2 }));
    expect(layers.map((l) => l.frameIndex)).toEqual([2, 3]);
    expect(layers.every((l) => l.direction === 'future')).toBe(true);
  });
  it('does not run past the timeline bounds', () => {
    const layers = onionLayers(0, 3, config({ prevFrames: 2, nextFrames: 5 }));
    expect(layers.map((l) => l.frameIndex)).toEqual([1, 2]);
  });
  it('fades further layers to a lower opacity', () => {
    const layers = onionLayers(
      3,
      5,
      config({ prevFrames: 2, nextFrames: 0, opacity: 0.4 }),
    );
    expect(layers[0].opacity).toBeGreaterThan(layers[1].opacity);
  });
  it('applies tints when enabled and omits them otherwise', () => {
    const tinted = onionLayers(
      2,
      5,
      config({ prevFrames: 1, nextFrames: 1, tint: true }),
    );
    expect(tinted.find((l) => l.direction === 'past')?.tint).toBe(PAST_TINT);
    expect(tinted.find((l) => l.direction === 'future')?.tint).toBe(
      FUTURE_TINT,
    );
    const untinted = onionLayers(2, 5, config({ tint: false }));
    expect(untinted.every((l) => l.tint === undefined)).toBe(true);
  });
});
