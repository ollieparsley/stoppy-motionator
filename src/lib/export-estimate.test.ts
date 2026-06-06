import { describe, expect, it } from 'vitest';
import {
  DEFAULT_EXPORT_OPTIONS,
  estimateExportBytes,
  exportDimensions,
  qualityFromSlider,
  sliderFromQuality,
  type ExportOptions,
} from './export-estimate';

function opts(overrides: Partial<ExportOptions> = {}): ExportOptions {
  return { ...DEFAULT_EXPORT_OPTIONS, ...overrides };
}

describe('exportDimensions', () => {
  it('produces square dimensions for 1:1', () => {
    expect(exportDimensions('1:1', '1080p')).toEqual({
      width: 1080,
      height: 1080,
    });
  });
  it('produces portrait dimensions for 9:16', () => {
    // Short edge (width) = 1080 → 1080×1920.
    expect(exportDimensions('9:16', '1080p')).toEqual({
      width: 1080,
      height: 1920,
    });
  });
  it('produces landscape dimensions for 16:9 at 720p', () => {
    expect(exportDimensions('16:9', '720p')).toEqual({
      width: 1280,
      height: 720,
    });
  });
  it('always returns even dimensions', () => {
    const d = exportDimensions('9:16', '720p');
    expect(d.width % 2).toBe(0);
    expect(d.height % 2).toBe(0);
  });
});

describe('estimateExportBytes', () => {
  it('returns 0 with no frames', () => {
    expect(estimateExportBytes(opts(), 0, 12, '16:9')).toBe(0);
  });
  it('grows with higher quality for mp4', () => {
    const low = estimateExportBytes(opts({ quality: 'low' }), 120, 12, '16:9');
    const high = estimateExportBytes(
      opts({ quality: 'high' }),
      120,
      12,
      '16:9',
    );
    expect(high).toBeGreaterThan(low);
  });
  it('adds bytes for included audio', () => {
    const withAudio = estimateExportBytes(
      opts({ includeAudio: true }),
      120,
      12,
      '16:9',
    );
    const without = estimateExportBytes(
      opts({ includeAudio: false }),
      120,
      12,
      '16:9',
    );
    expect(withAudio).toBeGreaterThan(without);
  });
  it('shrinks the gif when skipping frames', () => {
    const all = estimateExportBytes(
      opts({ format: 'gif', frameSkip: 1 }),
      120,
      12,
      '1:1',
    );
    const skipped = estimateExportBytes(
      opts({ format: 'gif', frameSkip: 3 }),
      120,
      12,
      '1:1',
    );
    expect(skipped).toBeLessThan(all);
  });
  it('estimates zip from average frame size', () => {
    expect(
      estimateExportBytes(opts({ format: 'zip' }), 10, 12, '1:1', 1000),
    ).toBe(10_000);
  });
  it('estimates a project file slightly above the raw frames', () => {
    const zip = estimateExportBytes(
      opts({ format: 'zip' }),
      10,
      12,
      '1:1',
      1000,
    );
    const project = estimateExportBytes(
      opts({ format: 'project' }),
      10,
      12,
      '1:1',
      1000,
    );
    expect(project).toBeGreaterThan(zip);
  });
  it('scales mp4 size down at lower resolution', () => {
    const hd = estimateExportBytes(
      opts({ resolution: '1080p' }),
      120,
      12,
      '16:9',
    );
    const sd = estimateExportBytes(
      opts({ resolution: '720p' }),
      120,
      12,
      '16:9',
    );
    expect(sd).toBeLessThan(hd);
  });
});

describe('quality slider mapping', () => {
  it('maps slider values to presets', () => {
    expect(qualityFromSlider(1)).toBe('low');
    expect(qualityFromSlider(2)).toBe('medium');
    expect(qualityFromSlider(3)).toBe('high');
    expect(qualityFromSlider(0)).toBe('low');
    expect(qualityFromSlider(9)).toBe('high');
  });
  it('round-trips presets back to slider values', () => {
    expect(sliderFromQuality('low')).toBe(1);
    expect(sliderFromQuality('medium')).toBe(2);
    expect(sliderFromQuality('high')).toBe(3);
  });
});
