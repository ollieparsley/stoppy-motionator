/**
 * Thin wrappers around URL.createObjectURL/revokeObjectURL that degrade
 * gracefully when the API is unavailable (e.g. some test environments), so the
 * store stays usable without a real browser.
 */
export function createObjectURL(blob: Blob): string {
  const url = globalThis.URL;
  if (url && typeof url.createObjectURL === 'function') {
    return url.createObjectURL(blob);
  }
  return '';
}

export function revokeObjectURL(objectUrl: string): void {
  const url = globalThis.URL;
  if (objectUrl && url && typeof url.revokeObjectURL === 'function') {
    url.revokeObjectURL(objectUrl);
  }
}
