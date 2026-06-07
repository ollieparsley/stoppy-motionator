import {
  DEFAULT_ONION,
  type AspectRatio,
  type GlobalSettings,
  type Project,
} from '../types';
import { createId } from './id';
import { clampFps } from './timing';

export interface NewProjectInput {
  name: string;
  aspectRatio: AspectRatio;
  fps: number;
}

/** Build a fresh Project from the New Project dialog input and global defaults. */
export function createProject(
  input: NewProjectInput,
  settings: GlobalSettings,
  now = Date.now(),
): Project {
  return {
    id: createId(),
    name: input.name.trim() || 'Untitled',
    aspectRatio: input.aspectRatio,
    fps: clampFps(input.fps),
    createdAt: now,
    updatedAt: now,
    gridEnabled: settings.defaultGridEnabled,
    onion: { ...DEFAULT_ONION },
    // Onion config is per-project; copy so projects don't share a reference.
    reverse: false,
  };
}

/** Produce a copy of a project with a new id and a "(copy)" name suffix. */
export function duplicateProjectMeta(
  project: Project,
  now = Date.now(),
): Project {
  return {
    ...project,
    id: createId(),
    name: `${project.name} (copy)`,
    createdAt: now,
    updatedAt: now,
    onion: { ...project.onion },
    thumbnailFrameId: undefined,
  };
}

/** Validate a project name for the New Project dialog. */
export function validateProjectName(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed.length === 0) return 'Please enter a project name.';
  if (trimmed.length > 40) return 'Name must be 40 characters or fewer.';
  return null;
}
