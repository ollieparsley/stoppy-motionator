import type { AudioTrack, Frame, Project } from '../../types';

export const BUNDLE_VERSION = 1;
export const MANIFEST_NAME = 'project.json';

export interface ProjectManifest {
  version: number;
  project: Project;
  frames: Frame[];
  tracks: AudioTrack[];
}

/** File name for a frame's binary inside the bundle. */
export function frameFileName(frame: Frame): string {
  return `frames/${String(frame.order).padStart(4, '0')}-${frame.id}.jpg`;
}

/** File name for an audio track's binary inside the bundle. */
export function trackFileName(track: AudioTrack): string {
  return `audio/${track.id}.bin`;
}

/** Build the serialisable manifest for a project bundle (pure). */
export function buildManifest(
  project: Project,
  frames: Frame[],
  tracks: AudioTrack[],
): ProjectManifest {
  return { version: BUNDLE_VERSION, project, frames, tracks };
}

/** Serialise a manifest to a JSON string. */
export function serializeManifest(manifest: ProjectManifest): string {
  return JSON.stringify(manifest, null, 2);
}

/**
 * Parse and validate a manifest from JSON. Throws on an unreadable or
 * unsupported bundle so the importer can surface a clear error.
 */
export function parseManifest(json: string): ProjectManifest {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error('This file is not a valid Stoppy project.');
  }
  if (
    !data ||
    typeof data !== 'object' ||
    typeof (data as ProjectManifest).version !== 'number' ||
    !(data as ProjectManifest).project ||
    !Array.isArray((data as ProjectManifest).frames)
  ) {
    throw new Error('This file is not a valid Stoppy project.');
  }
  const manifest = data as ProjectManifest;
  if (manifest.version > BUNDLE_VERSION) {
    throw new Error('This project was made with a newer version of the app.');
  }
  return { ...manifest, tracks: manifest.tracks ?? [] };
}
