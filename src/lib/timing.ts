/** Playback/export timing maths. Pure functions, FPS clamped to PRD §4.6. */

export const MIN_FPS = 1;
export const MAX_FPS = 30;
export const DEFAULT_FPS = 12;

/** Clamp an FPS value into the supported 1–30 range, rounding to an integer. */
export function clampFps(fps: number): number {
  if (Number.isNaN(fps)) return DEFAULT_FPS;
  return Math.min(MAX_FPS, Math.max(MIN_FPS, Math.round(fps)));
}

/** Total animation duration in seconds for a frame count at a given FPS. */
export function durationSeconds(frameCount: number, fps: number): number {
  const safeFps = clampFps(fps);
  if (frameCount <= 0) return 0;
  return frameCount / safeFps;
}

/** Milliseconds each frame is held on screen during playback. */
export function frameIntervalMs(fps: number): number {
  return 1000 / clampFps(fps);
}

/**
 * Human-readable duration, e.g. 0.8 → "0.8s", 75 → "1:15". Seconds under a
 * minute show one decimal; a minute or more switches to m:ss.
 */
export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0.0s';
  if (seconds < 60) return `${seconds.toFixed(1)}s`;
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  // Guard against rounding 59.6 → 60 producing "1:60".
  if (secs === 60) return `${mins + 1}:00`;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Live readout used in the New Project dialog and Speed slider, e.g.
 * "12 fps · 2.0s" for the supplied frame count.
 */
export function fpsReadout(fps: number, frameCount: number): string {
  const safeFps = clampFps(fps);
  return `${safeFps} fps · ${formatDuration(durationSeconds(frameCount, safeFps))}`;
}

/**
 * Which frame index should be on screen at a given elapsed time, looping when
 * requested. Returns 0 when there are no frames.
 */
export function frameAtTime(
  elapsedMs: number,
  frameCount: number,
  fps: number,
  loop: boolean,
): number {
  if (frameCount <= 0) return 0;
  const interval = frameIntervalMs(fps);
  const raw = Math.floor(elapsedMs / interval);
  if (loop) return ((raw % frameCount) + frameCount) % frameCount;
  return Math.min(frameCount - 1, Math.max(0, raw));
}
