import { describe, expect, it } from 'vitest';
import { audioTimelineLength, effectiveGain, isAudible } from './audio-mix';
import type { AudioTrack } from '../types';

function track(overrides: Partial<AudioTrack> = {}): AudioTrack {
  return {
    id: overrides.id ?? 'a',
    projectId: 'p',
    name: 'Track',
    startTime: 0,
    duration: 5,
    gain: 1,
    muted: false,
    solo: false,
    source: 'import',
    ...overrides,
  };
}

describe('effectiveGain', () => {
  it('scales track gain by master volume', () => {
    const t = track({ gain: 0.5 });
    expect(effectiveGain(t, [t], 0.5)).toBe(0.25);
  });
  it('returns 0 for muted tracks', () => {
    const t = track({ muted: true });
    expect(effectiveGain(t, [t], 1)).toBe(0);
  });
  it('silences non-soloed tracks when a solo is active', () => {
    const solo = track({ id: 'solo', solo: true });
    const other = track({ id: 'other' });
    expect(effectiveGain(other, [solo, other], 1)).toBe(0);
    expect(effectiveGain(solo, [solo, other], 1)).toBe(1);
  });
  it('ignores a soloed-but-muted track for the solo check', () => {
    const solo = track({ id: 'solo', solo: true, muted: true });
    const other = track({ id: 'other' });
    // The only soloed track is muted, so solo is not "active": other plays.
    expect(effectiveGain(other, [solo, other], 1)).toBe(1);
    expect(effectiveGain(solo, [solo, other], 1)).toBe(0);
  });
  it('clamps out-of-range gain and master values', () => {
    const t = track({ gain: 2 });
    expect(effectiveGain(t, [t], 5)).toBe(1);
    const bad = track({ gain: NaN });
    expect(effectiveGain(bad, [bad], 1)).toBe(0);
  });
});

describe('isAudible', () => {
  it('reflects effective gain', () => {
    const t = track();
    expect(isAudible(t, [t], 1)).toBe(true);
    expect(isAudible(track({ muted: true }), [t], 1)).toBe(false);
  });
});

describe('audioTimelineLength', () => {
  it('finds the furthest clip end', () => {
    const tracks = [
      track({ id: '1', startTime: 0, duration: 3 }),
      track({ id: '2', startTime: 4, duration: 2 }),
    ];
    expect(audioTimelineLength(tracks)).toBe(6);
  });
  it('returns 0 with no tracks', () => {
    expect(audioTimelineLength([])).toBe(0);
  });
});
