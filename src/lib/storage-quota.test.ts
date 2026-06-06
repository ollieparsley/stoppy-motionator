import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  freeBytes,
  isLowOnSpace,
  readStorageEstimate,
  usedFraction,
} from './storage-quota';

describe('usedFraction', () => {
  it('computes the fraction in use', () => {
    expect(usedFraction({ usedBytes: 50, quotaBytes: 100 })).toBe(0.5);
  });
  it('clamps to 0–1', () => {
    expect(usedFraction({ usedBytes: 200, quotaBytes: 100 })).toBe(1);
    expect(usedFraction({ usedBytes: 0, quotaBytes: 0 })).toBe(0);
  });
});

describe('freeBytes', () => {
  it('returns remaining bytes', () => {
    expect(freeBytes({ usedBytes: 30, quotaBytes: 100 })).toBe(70);
  });
  it('never goes negative', () => {
    expect(freeBytes({ usedBytes: 150, quotaBytes: 100 })).toBe(0);
  });
});

describe('isLowOnSpace', () => {
  it('warns past the threshold', () => {
    expect(isLowOnSpace({ usedBytes: 90, quotaBytes: 100 })).toBe(true);
    expect(isLowOnSpace({ usedBytes: 50, quotaBytes: 100 })).toBe(false);
  });
  it('does not warn with an unknown quota', () => {
    expect(isLowOnSpace({ usedBytes: 90, quotaBytes: 0 })).toBe(false);
  });
});

describe('readStorageEstimate', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  it('reads from navigator.storage when available', async () => {
    vi.stubGlobal('navigator', {
      storage: {
        estimate: async () => ({ usage: 1234, quota: 5678 }),
      },
    });
    expect(await readStorageEstimate()).toEqual({
      usedBytes: 1234,
      quotaBytes: 5678,
    });
  });
  it('falls back to zeroes without the API', async () => {
    vi.stubGlobal('navigator', {});
    expect(await readStorageEstimate()).toEqual({
      usedBytes: 0,
      quotaBytes: 0,
    });
  });
  it('falls back when the estimate throws', async () => {
    vi.stubGlobal('navigator', {
      storage: {
        estimate: async () => {
          throw new Error('denied');
        },
      },
    });
    expect(await readStorageEstimate()).toEqual({
      usedBytes: 0,
      quotaBytes: 0,
    });
  });
});
