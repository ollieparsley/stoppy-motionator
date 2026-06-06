/**
 * Serialises getUserMedia calls across the app.
 *
 * Browsers (notably iOS Safari and some Android Chrome builds) abort or reject
 * an in-flight permission request when a second getUserMedia call arrives
 * before the first prompt has been answered. Because the Studio requests the
 * camera (on capture-view mount) and primes the microphone (on project open)
 * at almost the same moment, those two prompts would otherwise race — and the
 * camera, which is requested first, is the one that gets cancelled. Routing
 * every request through this queue guarantees one prompt is fully resolved
 * before the next one starts (PRD §4.2, §4.7).
 */
let queue: Promise<unknown> = Promise.resolve();

export function requestUserMedia(
  constraints: MediaStreamConstraints,
): Promise<MediaStream> {
  // Chain onto the tail of the queue, ignoring whether the previous request
  // resolved or rejected — we only care that it has finished prompting.
  const run = queue
    .catch(() => undefined)
    .then(() => navigator.mediaDevices.getUserMedia(constraints));
  // Keep the queue alive on failure so later requests still wait their turn.
  queue = run.catch(() => undefined);
  return run;
}

/** Reset the queue. Test-only — keeps cases independent of each other. */
export function resetMediaQueue(): void {
  queue = Promise.resolve();
}
