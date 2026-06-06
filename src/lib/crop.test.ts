import { describe, expect, it } from 'vitest';
import { aspectValue, coverCrop } from './crop';

describe('aspectValue', () => {
  it('computes width/height ratios', () => {
    expect(aspectValue('1:1')).toBe(1);
    expect(aspectValue('16:9')).toBeCloseTo(16 / 9);
    expect(aspectValue('9:16')).toBeCloseTo(9 / 16);
  });
});

describe('coverCrop', () => {
  it('returns an empty rect for degenerate sources', () => {
    expect(coverCrop(0, 0, '1:1')).toEqual({
      sx: 0,
      sy: 0,
      sWidth: 0,
      sHeight: 0,
    });
  });

  it('crops the sides of a too-wide source for 1:1', () => {
    const crop = coverCrop(1920, 1080, '1:1');
    expect(crop.sWidth).toBe(1080);
    expect(crop.sHeight).toBe(1080);
    expect(crop.sx).toBe((1920 - 1080) / 2);
    expect(crop.sy).toBe(0);
  });

  it('crops top/bottom of a too-tall source for 16:9', () => {
    const crop = coverCrop(1080, 1920, '16:9');
    expect(crop.sWidth).toBe(1080);
    expect(crop.sHeight).toBeCloseTo(1080 / (16 / 9));
    expect(crop.sx).toBe(0);
    expect(crop.sy).toBeGreaterThan(0);
  });

  it('returns the full frame when the ratio already matches', () => {
    const crop = coverCrop(1000, 1000, '1:1');
    expect(crop).toMatchObject({ sx: 0, sy: 0, sWidth: 1000, sHeight: 1000 });
  });
});
