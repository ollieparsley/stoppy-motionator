/** Core domain types for Stoppy Motionator. See PRD §6 (data model). */

/** Aspect ratios are chosen at creation and locked thereafter (PRD §4.1). */
export type AspectRatio = '1:1' | '9:16' | '16:9';

export type ThemePreference = 'light' | 'dark' | 'system';

export type FrameSource = 'capture' | 'import';

export interface OnionConfig {
  enabled: boolean;
  /** Number of previous frames shown as overlays. */
  prevFrames: number;
  /** Number of next frames shown as overlays. */
  nextFrames: number;
  /** Overlay opacity, 0–1. */
  opacity: number;
  /** Tint past/future frames to convey direction. */
  tint: boolean;
}

export interface Project {
  id: string;
  name: string;
  aspectRatio: AspectRatio;
  createdAt: number;
  updatedAt: number;
  fps: number;
  gridEnabled: boolean;
  onion: OnionConfig;
  /** Play and export the timeline back-to-front. Absent counts as false. */
  reverse?: boolean;
  /** Frame id used for the library thumbnail (defaults to last frame). */
  thumbnailFrameId?: string;
}

export interface Frame {
  id: string;
  projectId: string;
  /** Position in the timeline; contiguous integers starting at 0. */
  order: number;
  width: number;
  height: number;
  source: FrameSource;
  createdAt: number;
  /** Stored blob size in bytes, for per-project storage accounting. */
  bytes?: number;
}

export interface AudioTrack {
  id: string;
  projectId: string;
  name: string;
  /** Seconds from the start of the timeline where the clip begins. */
  startTime: number;
  /** Clip duration in seconds. */
  duration: number;
  /** Linear gain, 0–1. */
  gain: number;
  muted: boolean;
  solo: boolean;
  source: 'mic' | 'import';
  /** Stored blob size in bytes, for per-project storage accounting. */
  bytes?: number;
}

export interface GlobalSettings {
  defaultFps: number;
  defaultGridEnabled: boolean;
  theme: ThemePreference;
  lastOpenedProjectId?: string;
  /** Onboarding completed flag — gates the first-run flow. */
  onboardingComplete: boolean;
}

export const DEFAULT_ONION: OnionConfig = {
  enabled: false,
  prevFrames: 1,
  nextFrames: 0,
  opacity: 0.4,
  tint: true,
};

export const DEFAULT_SETTINGS: GlobalSettings = {
  defaultFps: 12,
  defaultGridEnabled: false,
  theme: 'system',
  onboardingComplete: false,
};

/** Pixel dimensions for each aspect ratio at a given longest-edge target. */
export const ASPECT_DIMENSIONS: Record<AspectRatio, { w: number; h: number }> =
  {
    '1:1': { w: 1, h: 1 },
    '9:16': { w: 9, h: 16 },
    '16:9': { w: 16, h: 9 },
  };
