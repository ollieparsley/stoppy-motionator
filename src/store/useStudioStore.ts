import { create } from 'zustand';
import type { AudioTrack, Frame, OnionConfig, Project } from '../types';
import { createId } from '../lib/id';
import { clampFps } from '../lib/timing';
import {
  appendFrame,
  clampIndex,
  moveFrame as moveFrameInList,
  removeFrames,
} from '../lib/frames';
import { createObjectURL, revokeObjectURL } from '../lib/object-url';
import { getRepository } from './repository';

type StudioMode = 'capture' | 'playback';

interface NewFrameInput {
  blob: Blob;
  width: number;
  height: number;
  source: 'capture' | 'import';
}

interface StudioState {
  project: Project | null;
  frames: Frame[];
  /** frameId → object URL for display. */
  frameUrls: Record<string, string>;
  tracks: AudioTrack[];
  currentIndex: number;
  mode: StudioMode;
  isPlaying: boolean;
  loop: boolean;
  playbackFps: number;
  masterVolume: number;
  selection: Set<string>;

  open: (projectId: string) => Promise<void>;
  close: () => void;

  addFrame: (input: NewFrameInput) => Promise<Frame | undefined>;
  retakeLast: () => Promise<void>;
  deleteFrame: (id: string) => Promise<void>;
  deleteSelected: () => Promise<void>;
  duplicateFrame: (id: string) => Promise<void>;
  moveFrame: (from: number, to: number) => Promise<void>;

  setCurrentIndex: (index: number) => void;
  goFirst: () => void;
  goLast: () => void;
  stepNext: () => void;
  stepPrev: () => void;

  setMode: (mode: StudioMode) => void;
  setPlaying: (playing: boolean) => void;
  togglePlay: () => void;
  setLoop: (loop: boolean) => void;
  setPlaybackFps: (fps: number) => void;

  toggleGrid: () => void;
  toggleReverse: () => void;
  setOnion: (patch: Partial<OnionConfig>) => void;

  toggleSelect: (id: string) => void;
  clearSelection: () => void;

  addTrack: (
    track: Omit<AudioTrack, 'id' | 'projectId'>,
    blob?: Blob,
  ) => Promise<AudioTrack | undefined>;
  removeTrack: (id: string) => Promise<void>;
  renameTrack: (id: string, name: string) => void;
  setTrackGain: (id: string, gain: number) => void;
  toggleMute: (id: string) => void;
  toggleSolo: (id: string) => void;
  setMasterVolume: (volume: number) => void;
}

function persistProject(project: Project): Project {
  const updated = { ...project, updatedAt: Date.now() };
  void getRepository().saveProject(updated);
  return updated;
}

function persistTrack(track: AudioTrack): void {
  void getRepository().saveTrack(track);
}

export const useStudioStore = create<StudioState>((set, get) => ({
  project: null,
  frames: [],
  frameUrls: {},
  tracks: [],
  currentIndex: 0,
  mode: 'capture',
  isPlaying: false,
  loop: true,
  playbackFps: 12,
  masterVolume: 1,
  selection: new Set(),

  async open(projectId) {
    const repo = getRepository();
    const project = await repo.getProject(projectId);
    if (!project) return;
    const frames = await repo.listFrames(projectId);
    const tracks = await repo.listTracks(projectId);
    const frameUrls: Record<string, string> = {};
    for (const frame of frames) {
      const blob = await repo.getFrameBlob(frame.id);
      if (blob) frameUrls[frame.id] = createObjectURL(blob);
    }
    set({
      project,
      frames,
      tracks,
      frameUrls,
      currentIndex: Math.max(0, frames.length - 1),
      mode: 'capture',
      isPlaying: false,
      playbackFps: project.fps,
      selection: new Set(),
    });
  },

  close() {
    for (const url of Object.values(get().frameUrls)) revokeObjectURL(url);
    set({
      project: null,
      frames: [],
      frameUrls: {},
      tracks: [],
      currentIndex: 0,
      isPlaying: false,
      selection: new Set(),
    });
  },

  async addFrame({ blob, width, height, source }) {
    const { project, frames, frameUrls } = get();
    if (!project) return undefined;
    const frame: Frame = {
      id: createId(),
      projectId: project.id,
      order: frames.length,
      width,
      height,
      source,
      createdAt: Date.now(),
      bytes: blob.size,
    };
    await getRepository().saveFrame(frame, blob);
    const nextFrames = appendFrame(frames, frame);
    set({
      frames: nextFrames,
      frameUrls: { ...frameUrls, [frame.id]: createObjectURL(blob) },
      currentIndex: nextFrames.length - 1,
      project: persistProject(project),
    });
    return frame;
  },

  async retakeLast() {
    const { frames } = get();
    if (frames.length === 0) return;
    await get().deleteFrame(frames[frames.length - 1].id);
  },

  async deleteFrame(id) {
    const { project, frames, frameUrls, currentIndex } = get();
    await getRepository().deleteFrame(id);
    const next = removeFrames(frames, new Set([id]));
    const url = frameUrls[id];
    if (url) revokeObjectURL(url);
    const { [id]: _removed, ...restUrls } = frameUrls;
    set({
      frames: next,
      frameUrls: restUrls,
      currentIndex: clampIndex(currentIndex, next.length),
      ...(project ? { project: persistProject(project) } : {}),
    });
  },

  async deleteSelected() {
    const { selection } = get();
    for (const id of selection) await get().deleteFrame(id);
    set({ selection: new Set() });
  },

  async duplicateFrame(id) {
    const { project, frames, frameUrls } = get();
    if (!project) return;
    const source = frames.find((f) => f.id === id);
    if (!source) return;
    const repo = getRepository();
    const blob = await repo.getFrameBlob(id);
    const copy: Frame = {
      ...source,
      id: createId(),
      order: frames.length,
      createdAt: Date.now(),
    };
    await repo.saveFrame(copy, blob);
    set({
      frames: appendFrame(frames, copy),
      frameUrls: blob
        ? { ...frameUrls, [copy.id]: createObjectURL(blob) }
        : frameUrls,
      project: persistProject(project),
    });
  },

  async moveFrame(from, to) {
    const { project, frames } = get();
    const next = moveFrameInList(frames, from, to);
    if (next === frames) return; // no-op move
    set({
      frames: next,
      ...(project ? { project: persistProject(project) } : {}),
    });
    // Persist new ordering.
    const repo = getRepository();
    for (const frame of next) void repo.saveFrame(frame);
  },

  setCurrentIndex: (index) =>
    set((s) => ({ currentIndex: clampIndex(index, s.frames.length) })),
  goFirst: () => set({ currentIndex: 0 }),
  goLast: () =>
    set((s) => ({ currentIndex: Math.max(0, s.frames.length - 1) })),
  stepNext: () =>
    set((s) => ({
      currentIndex: clampIndex(s.currentIndex + 1, s.frames.length),
    })),
  stepPrev: () =>
    set((s) => ({
      currentIndex: clampIndex(s.currentIndex - 1, s.frames.length),
    })),

  setMode: (mode) => set({ mode, isPlaying: false }),
  setPlaying: (isPlaying) => set({ isPlaying }),
  togglePlay: () => set((s) => ({ isPlaying: !s.isPlaying })),
  setLoop: (loop) => set({ loop }),

  setPlaybackFps(fps) {
    const safe = clampFps(fps);
    const { project } = get();
    set({
      playbackFps: safe,
      project: project ? persistProject({ ...project, fps: safe }) : project,
    });
  },

  toggleGrid() {
    const { project } = get();
    if (!project) return;
    set({
      project: persistProject({
        ...project,
        gridEnabled: !project.gridEnabled,
      }),
    });
  },

  toggleReverse() {
    const { project } = get();
    if (!project) return;
    set({
      project: persistProject({
        ...project,
        reverse: !project.reverse,
      }),
    });
  },

  setOnion(patch) {
    const { project } = get();
    if (!project) return;
    set({
      project: persistProject({
        ...project,
        onion: { ...project.onion, ...patch },
      }),
    });
  },

  toggleSelect(id) {
    const selection = new Set(get().selection);
    if (selection.has(id)) selection.delete(id);
    else selection.add(id);
    set({ selection });
  },
  clearSelection: () => set({ selection: new Set() }),

  async addTrack(input, blob) {
    const { project, tracks } = get();
    if (!project) return undefined;
    const track: AudioTrack = {
      ...input,
      id: createId(),
      projectId: project.id,
      bytes: blob?.size ?? input.bytes,
    };
    await getRepository().saveTrack(track, blob);
    set({ tracks: [...tracks, track], project: persistProject(project) });
    return track;
  },

  async removeTrack(id) {
    const { project } = get();
    await getRepository().deleteTrack(id);
    set({
      tracks: get().tracks.filter((t) => t.id !== id),
      ...(project ? { project: persistProject(project) } : {}),
    });
  },

  renameTrack(id, name) {
    updateTrack(set, get, id, { name: name.trim() || 'Track' });
  },
  setTrackGain(id, gain) {
    updateTrack(set, get, id, { gain: clamp01(gain) });
  },
  toggleMute(id) {
    const track = get().tracks.find((t) => t.id === id);
    if (track) updateTrack(set, get, id, { muted: !track.muted });
  },
  toggleSolo(id) {
    const track = get().tracks.find((t) => t.id === id);
    if (track) updateTrack(set, get, id, { solo: !track.solo });
  },
  setMasterVolume: (volume) => set({ masterVolume: clamp01(volume) }),
}));

function updateTrack(
  set: (partial: Partial<StudioState>) => void,
  get: () => StudioState,
  id: string,
  patch: Partial<AudioTrack>,
): void {
  const { project } = get();
  const tracks = get().tracks.map((t) => {
    if (t.id !== id) return t;
    const updated = { ...t, ...patch };
    persistTrack(updated);
    return updated;
  });
  set({ tracks, ...(project ? { project: persistProject(project) } : {}) });
}

function clamp01(v: number): number {
  if (Number.isNaN(v)) return 0;
  return Math.min(1, Math.max(0, v));
}
