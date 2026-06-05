/** Byte and relative-date formatting helpers used across the UI. */

const UNITS = ['B', 'KB', 'MB', 'GB', 'TB'];

/** Format a byte count as a friendly size string, e.g. 1536 → "1.5 KB". */
export function formatBytes(bytes: number, decimals = 1): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const i = Math.min(
    UNITS.length - 1,
    Math.floor(Math.log(bytes) / Math.log(1024)),
  );
  const value = bytes / Math.pow(1024, i);
  // Bytes are always whole; larger units keep the requested precision.
  const fixed = i === 0 ? value.toFixed(0) : value.toFixed(decimals);
  return `${fixed} ${UNITS[i]}`;
}

/** Pluralise a noun against a count, e.g. (1, 'frame') → "1 frame". */
export function pluralize(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;

/**
 * Relative time such as "just now", "2 days ago", "3 weeks ago". `now` is
 * injectable for deterministic tests.
 */
export function relativeTime(timestamp: number, now = Date.now()): string {
  const diff = Math.max(0, now - timestamp);
  if (diff < MINUTE) return 'just now';
  if (diff < HOUR) {
    const m = Math.floor(diff / MINUTE);
    return `${m} ${m === 1 ? 'minute' : 'minutes'} ago`;
  }
  if (diff < DAY) {
    const h = Math.floor(diff / HOUR);
    return `${h} ${h === 1 ? 'hour' : 'hours'} ago`;
  }
  if (diff < WEEK) {
    const d = Math.floor(diff / DAY);
    return `${d} ${d === 1 ? 'day' : 'days'} ago`;
  }
  const w = Math.floor(diff / WEEK);
  return `${w} ${w === 1 ? 'week' : 'weeks'} ago`;
}
