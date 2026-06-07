import { afterEach, describe, expect, it, vi } from 'vitest';
import { canShareFile, fileStem, pickVideoMime, shareBlob } from './exporter';

describe('fileStem', () => {
  it('slugifies a project name', () => {
    expect(fileStem('Robot Adventure!')).toBe('robot-adventure');
    expect(fileStem('  Clay   Dino  ')).toBe('clay-dino');
  });
  it('falls back for empty/symbol-only names', () => {
    expect(fileStem('***')).toBe('animation');
    expect(fileStem('')).toBe('animation');
  });
});

describe('pickVideoMime', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('returns a webm fallback when MediaRecorder is absent', () => {
    vi.stubGlobal('MediaRecorder', undefined);
    expect(pickVideoMime()).toEqual({ mime: '', ext: 'webm' });
  });

  it('prefers MP4 when supported', () => {
    vi.stubGlobal('MediaRecorder', {
      isTypeSupported: (m: string) => m.startsWith('video/mp4'),
    });
    expect(pickVideoMime().ext).toBe('mp4');
  });

  it('falls back to webm when only webm is supported', () => {
    vi.stubGlobal('MediaRecorder', {
      isTypeSupported: (m: string) => m.startsWith('video/webm'),
    });
    expect(pickVideoMime().ext).toBe('webm');
  });
});

const blob = () => new Blob(['x'], { type: 'application/zip' });

describe('canShareFile', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('returns false when navigator.canShare is absent', () => {
    vi.stubGlobal('navigator', {});
    expect(canShareFile(blob(), 'a.stoppy')).toBe(false);
  });

  it('returns false when canShare rejects the files', () => {
    vi.stubGlobal('navigator', { canShare: () => false });
    expect(canShareFile(blob(), 'a.stoppy')).toBe(false);
  });

  it('returns false when canShare throws', () => {
    vi.stubGlobal('navigator', {
      canShare: () => {
        throw new Error('nope');
      },
    });
    expect(canShareFile(blob(), 'a.stoppy')).toBe(false);
  });

  it('returns true when canShare accepts the files', () => {
    vi.stubGlobal('navigator', {
      canShare: (d: { files: File[] }) => d.files.length === 1,
    });
    expect(canShareFile(blob(), 'a.stoppy')).toBe(true);
  });
});

describe('shareBlob', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('resolves true when the share succeeds', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { share });
    await expect(shareBlob(blob(), 'a.stoppy')).resolves.toBe(true);
    expect(share).toHaveBeenCalledOnce();
  });

  it('returns false when the user cancels (AbortError)', async () => {
    vi.stubGlobal('navigator', {
      share: () =>
        Promise.reject(new DOMException('cancelled', 'AbortError')),
    });
    await expect(shareBlob(blob(), 'a.stoppy')).resolves.toBe(false);
  });

  it('rethrows non-abort errors', async () => {
    vi.stubGlobal('navigator', {
      share: () => Promise.reject(new Error('disk full')),
    });
    await expect(shareBlob(blob(), 'a.stoppy')).rejects.toThrow('disk full');
  });
});
