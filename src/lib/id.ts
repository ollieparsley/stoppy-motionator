/**
 * Generates a unique id. Prefers `crypto.randomUUID` where available, falling
 * back to a timestamp+random combination for older environments.
 */
export function createId(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') {
    return c.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
