import { afterEach, describe, expect, it, vi } from 'vitest';
import { createId } from './id';

describe('createId', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('produces unique values', () => {
    const ids = new Set(Array.from({ length: 100 }, () => createId()));
    expect(ids.size).toBe(100);
  });

  it('uses the fallback when randomUUID is unavailable', () => {
    vi.stubGlobal('crypto', {});
    const id = createId();
    expect(id).toMatch(/^[a-z0-9]+-[a-z0-9]+$/);
  });
});
