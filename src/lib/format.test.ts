import { describe, expect, it } from 'vitest';
import { formatBytes, pluralize, relativeTime } from './format';

describe('formatBytes', () => {
  it('formats zero and negatives', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(-10)).toBe('0 B');
  });
  it('formats bytes without decimals', () => {
    expect(formatBytes(512)).toBe('512 B');
  });
  it('formats KB/MB/GB with one decimal', () => {
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.0 MB');
    expect(formatBytes(2 * 1024 * 1024 * 1024)).toBe('2.0 GB');
  });
  it('respects custom precision', () => {
    expect(formatBytes(1536, 2)).toBe('1.50 KB');
  });
});

describe('pluralize', () => {
  it('keeps singular for 1', () => {
    expect(pluralize(1, 'frame')).toBe('1 frame');
  });
  it('adds s otherwise', () => {
    expect(pluralize(0, 'frame')).toBe('0 frames');
    expect(pluralize(42, 'frame')).toBe('42 frames');
  });
});

describe('relativeTime', () => {
  const now = 1_000_000_000_000;
  it('handles just now', () => {
    expect(relativeTime(now - 5_000, now)).toBe('just now');
  });
  it('handles minutes', () => {
    expect(relativeTime(now - 60_000, now)).toBe('1 minute ago');
    expect(relativeTime(now - 5 * 60_000, now)).toBe('5 minutes ago');
  });
  it('handles hours', () => {
    expect(relativeTime(now - 3 * 3_600_000, now)).toBe('3 hours ago');
    expect(relativeTime(now - 3_600_000, now)).toBe('1 hour ago');
  });
  it('handles days', () => {
    expect(relativeTime(now - 2 * 86_400_000, now)).toBe('2 days ago');
    expect(relativeTime(now - 86_400_000, now)).toBe('1 day ago');
  });
  it('handles weeks', () => {
    expect(relativeTime(now - 14 * 86_400_000, now)).toBe('2 weeks ago');
    expect(relativeTime(now - 7 * 86_400_000, now)).toBe('1 week ago');
  });
  it('never reports negative time', () => {
    expect(relativeTime(now + 10_000, now)).toBe('just now');
  });
});
