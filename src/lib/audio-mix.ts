import type { AudioTrack } from '../types';

/**
 * Compute the effective playback gain for a single track, accounting for
 * per-track mute, the solo state across the whole project, and master volume.
 *
 * Rules (PRD §4.7):
 *  - If any track is soloed, only soloed tracks are audible.
 *  - A muted track is always silent, even if soloed.
 *  - The final gain is the track gain scaled by master volume.
 */
export function effectiveGain(
  track: AudioTrack,
  allTracks: AudioTrack[],
  masterVolume: number,
): number {
  const soloActive = allTracks.some((t) => t.solo && !t.muted);
  if (track.muted) return 0;
  if (soloActive && !track.solo) return 0;
  return clamp01(track.gain) * clamp01(masterVolume);
}

/** True when a track will produce no sound given the current mix state. */
export function isAudible(
  track: AudioTrack,
  allTracks: AudioTrack[],
  masterVolume: number,
): boolean {
  return effectiveGain(track, allTracks, masterVolume) > 0;
}

/** Latest point in time (seconds) covered by any audio clip. */
export function audioTimelineLength(tracks: AudioTrack[]): number {
  return tracks.reduce((max, t) => Math.max(max, t.startTime + t.duration), 0);
}

function clamp01(v: number): number {
  if (Number.isNaN(v)) return 0;
  return Math.min(1, Math.max(0, v));
}
