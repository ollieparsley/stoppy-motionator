/** Storage-quota helpers for the usage indicator and low-space warning. */

export interface StorageEstimate {
  usedBytes: number;
  quotaBytes: number;
}

/** Fraction of quota in use, clamped to 0–1. */
export function usedFraction(estimate: StorageEstimate): number {
  if (estimate.quotaBytes <= 0) return 0;
  return Math.min(1, Math.max(0, estimate.usedBytes / estimate.quotaBytes));
}

export function freeBytes(estimate: StorageEstimate): number {
  return Math.max(0, estimate.quotaBytes - estimate.usedBytes);
}

/** Warn once usage crosses 85% of the available quota (PRD §4.1 / §13). */
export const LOW_SPACE_THRESHOLD = 0.85;

export function isLowOnSpace(
  estimate: StorageEstimate,
  threshold = LOW_SPACE_THRESHOLD,
): boolean {
  if (estimate.quotaBytes <= 0) return false;
  return usedFraction(estimate) >= threshold;
}

/**
 * Read the real storage estimate from the browser where available. Falls back
 * to a conservative default so the UI always has numbers to show.
 */
export async function readStorageEstimate(): Promise<StorageEstimate> {
  const nav = globalThis.navigator;
  if (nav?.storage?.estimate) {
    try {
      const est = await nav.storage.estimate();
      return {
        usedBytes: est.usage ?? 0,
        quotaBytes: est.quota ?? 0,
      };
    } catch {
      // fall through to default
    }
  }
  return { usedBytes: 0, quotaBytes: 0 };
}
