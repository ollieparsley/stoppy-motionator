import { describe, expect, it } from 'vitest';
import {
  clampFps,
  durationSeconds,
  formatDuration,
  fpsReadout,
  frameAtTime,
  frameIntervalMs,
} from './timing';

describe('clampFps', () => {
  it('clamps below the minimum', () => {
    expect(clampFps(0)).toBe(1);
    expect(clampFps(-5)).toBe(1);
  });
  it('clamps above the maximum', () => {
    expect(clampFps(31)).toBe(30);
    expect(clampFps(1000)).toBe(30);
  });
  it('rounds fractional values', () => {
    expect(clampFps(12.4)).toBe(12);
    expect(clampFps(12.6)).toBe(13);
  });
  it('falls back to the default for NaN', () => {
    expect(clampFps(NaN)).toBe(12);
  });
});

describe('durationSeconds', () => {
  it('divides frames by fps', () => {
    expect(durationSeconds(24, 12)).toBe(2);
    expect(durationSeconds(12, 12)).toBe(1);
  });
  it('returns 0 for no frames', () => {
    expect(durationSeconds(0, 12)).toBe(0);
    expect(durationSeconds(-3, 12)).toBe(0);
  });
});

describe('frameIntervalMs', () => {
  it('computes ms per frame', () => {
    expect(frameIntervalMs(10)).toBe(100);
    expect(frameIntervalMs(1)).toBe(1000);
  });
});

describe('formatDuration', () => {
  it('shows one decimal under a minute', () => {
    expect(formatDuration(0.8)).toBe('0.8s');
    expect(formatDuration(2)).toBe('2.0s');
  });
  it('formats minutes as m:ss', () => {
    expect(formatDuration(75)).toBe('1:15');
    expect(formatDuration(60)).toBe('1:00');
  });
  it('handles the 59.6 rounding edge', () => {
    expect(formatDuration(119.6)).toBe('2:00');
  });
  it('returns 0.0s for non-positive input', () => {
    expect(formatDuration(0)).toBe('0.0s');
    expect(formatDuration(-1)).toBe('0.0s');
    expect(formatDuration(Infinity)).toBe('0.0s');
  });
});

describe('fpsReadout', () => {
  it('combines fps and duration', () => {
    expect(fpsReadout(12, 24)).toBe('12 fps · 2.0s');
  });
});

describe('frameAtTime', () => {
  it('returns 0 with no frames', () => {
    expect(frameAtTime(500, 0, 12, true)).toBe(0);
  });
  it('advances frames over time', () => {
    expect(frameAtTime(0, 10, 10, false)).toBe(0);
    expect(frameAtTime(250, 10, 10, false)).toBe(2);
  });
  it('clamps to the last frame when not looping', () => {
    expect(frameAtTime(10_000, 10, 10, false)).toBe(9);
  });
  it('wraps around when looping', () => {
    // 10 fps → 100ms/frame; 1050ms → frame 10 → wraps to index 0
    expect(frameAtTime(1050, 10, 10, true)).toBe(0);
    expect(frameAtTime(1150, 10, 10, true)).toBe(1);
  });
});
