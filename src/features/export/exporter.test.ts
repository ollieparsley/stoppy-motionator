import { afterEach, describe, expect, it, vi } from 'vitest';
import { fileStem, pickVideoMime } from './exporter';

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
