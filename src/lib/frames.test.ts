import { describe, expect, it } from 'vitest';
import {
  appendFrame,
  clampIndex,
  moveFrame,
  orderFrames,
  reindex,
  removeFrames,
} from './frames';
import type { Frame } from '../types';

function makeFrames(n: number): Frame[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `f${i}`,
    projectId: 'p',
    order: i,
    width: 100,
    height: 100,
    source: 'capture' as const,
    createdAt: i,
  }));
}

describe('reindex', () => {
  it('assigns contiguous order values', () => {
    const frames = makeFrames(3).reverse();
    expect(reindex(frames).map((f) => f.order)).toEqual([0, 1, 2]);
  });
  it('preserves identity when order already matches', () => {
    const frames = makeFrames(2);
    const result = reindex(frames);
    expect(result[0]).toBe(frames[0]);
  });
});

describe('moveFrame', () => {
  it('moves a frame forward and re-indexes', () => {
    const frames = makeFrames(4);
    const moved = moveFrame(frames, 0, 2);
    expect(moved.map((f) => f.id)).toEqual(['f1', 'f2', 'f0', 'f3']);
    expect(moved.map((f) => f.order)).toEqual([0, 1, 2, 3]);
  });
  it('moves a frame backward', () => {
    const moved = moveFrame(makeFrames(4), 3, 0);
    expect(moved.map((f) => f.id)).toEqual(['f3', 'f0', 'f1', 'f2']);
  });
  it('returns the input for no-op or out-of-range moves', () => {
    const frames = makeFrames(3);
    expect(moveFrame(frames, 1, 1)).toBe(frames);
    expect(moveFrame(frames, -1, 2)).toBe(frames);
    expect(moveFrame(frames, 0, 9)).toBe(frames);
  });
});

describe('removeFrames', () => {
  it('removes matching ids and re-indexes', () => {
    const result = removeFrames(makeFrames(4), new Set(['f1', 'f3']));
    expect(result.map((f) => f.id)).toEqual(['f0', 'f2']);
    expect(result.map((f) => f.order)).toEqual([0, 1]);
  });
});

describe('appendFrame', () => {
  it('adds to the end with the next order', () => {
    const frames = makeFrames(2);
    const extra: Frame = {
      id: 'new',
      projectId: 'p',
      order: 99,
      width: 1,
      height: 1,
      source: 'import',
      createdAt: 9,
    };
    const result = appendFrame(frames, extra);
    expect(result).toHaveLength(3);
    expect(result[2]).toMatchObject({ id: 'new', order: 2 });
  });
});

describe('clampIndex', () => {
  it('clamps within range', () => {
    expect(clampIndex(5, 3)).toBe(2);
    expect(clampIndex(-1, 3)).toBe(0);
    expect(clampIndex(1, 3)).toBe(1);
  });
  it('returns 0 for empty timelines', () => {
    expect(clampIndex(2, 0)).toBe(0);
  });
});

describe('orderFrames', () => {
  it('returns the same array reference when not reversed', () => {
    const frames = makeFrames(3);
    expect(orderFrames(frames, false)).toBe(frames);
    expect(orderFrames(frames, undefined)).toBe(frames);
  });
  it('returns a back-to-front copy when reversed', () => {
    const frames = makeFrames(3);
    const reversed = orderFrames(frames, true);
    expect(reversed.map((f) => f.id)).toEqual(['f2', 'f1', 'f0']);
    // The input array must not be mutated.
    expect(frames.map((f) => f.id)).toEqual(['f0', 'f1', 'f2']);
  });
  it('handles an empty timeline', () => {
    expect(orderFrames([], true)).toEqual([]);
  });
});
