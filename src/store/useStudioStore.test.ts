import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useStudioStore } from './useStudioStore';
import { useSettingsStore } from './useSettingsStore';
import { getRepository, setRepository } from './repository';
import { createMemoryRepository } from '../lib/storage/repository';
import { createProject } from '../lib/project-factory';
import { DEFAULT_SETTINGS, type Project } from '../types';

function blob(bytes = 8): Blob {
  return new Blob([new Uint8Array(bytes)]);
}

async function openFreshProject(): Promise<Project> {
  const project = createProject(
    { name: 'Studio Test', aspectRatio: '9:16', fps: 12 },
    DEFAULT_SETTINGS,
  );
  await getRepository().saveProject(project);
  await useStudioStore.getState().open(project.id);
  return project;
}

async function addFrames(n: number) {
  for (let i = 0; i < n; i++) {
    await useStudioStore
      .getState()
      .addFrame({ blob: blob(), width: 100, height: 100, source: 'capture' });
  }
}

describe('useStudioStore', () => {
  beforeEach(async () => {
    setRepository(createMemoryRepository());
    useSettingsStore.setState({
      settings: { ...DEFAULT_SETTINGS },
      loaded: true,
    });
    useStudioStore.getState().close();
  });

  it('opens a project and seeds playback fps', async () => {
    const project = await openFreshProject();
    expect(useStudioStore.getState().project?.id).toBe(project.id);
    expect(useStudioStore.getState().playbackFps).toBe(12);
  });

  it('adds frames and advances the current index', async () => {
    await openFreshProject();
    await addFrames(3);
    const state = useStudioStore.getState();
    expect(state.frames).toHaveLength(3);
    expect(state.currentIndex).toBe(2);
    expect(await getRepository().listFrames(state.project!.id)).toHaveLength(3);
  });

  it('retakes the last frame', async () => {
    await openFreshProject();
    await addFrames(2);
    await useStudioStore.getState().retakeLast();
    expect(useStudioStore.getState().frames).toHaveLength(1);
  });

  it('deletes a specific frame and clamps the index', async () => {
    await openFreshProject();
    await addFrames(3);
    const id = useStudioStore.getState().frames[0].id;
    await useStudioStore.getState().deleteFrame(id);
    const state = useStudioStore.getState();
    expect(state.frames).toHaveLength(2);
    expect(state.currentIndex).toBeLessThanOrEqual(1);
  });

  it('multi-selects and bulk-deletes', async () => {
    await openFreshProject();
    await addFrames(3);
    const [f0, , f2] = useStudioStore.getState().frames;
    useStudioStore.getState().toggleSelect(f0.id);
    useStudioStore.getState().toggleSelect(f2.id);
    expect(useStudioStore.getState().selection.size).toBe(2);
    await useStudioStore.getState().deleteSelected();
    expect(useStudioStore.getState().frames).toHaveLength(1);
    expect(useStudioStore.getState().selection.size).toBe(0);
  });

  it('duplicates a frame', async () => {
    await openFreshProject();
    await addFrames(1);
    const id = useStudioStore.getState().frames[0].id;
    await useStudioStore.getState().duplicateFrame(id);
    expect(useStudioStore.getState().frames).toHaveLength(2);
  });

  it('reorders frames and persists the new order', async () => {
    await openFreshProject();
    await addFrames(3);
    const before = useStudioStore.getState().frames.map((f) => f.id);
    await useStudioStore.getState().moveFrame(0, 2);
    const after = useStudioStore.getState().frames.map((f) => f.id);
    expect(after).toEqual([before[1], before[2], before[0]]);
    expect(useStudioStore.getState().frames.map((f) => f.order)).toEqual([
      0, 1, 2,
    ]);
  });

  it('navigates frames with step/first/last', async () => {
    await openFreshProject();
    await addFrames(4);
    const s = useStudioStore.getState();
    s.goFirst();
    expect(useStudioStore.getState().currentIndex).toBe(0);
    s.stepNext();
    expect(useStudioStore.getState().currentIndex).toBe(1);
    s.stepPrev();
    expect(useStudioStore.getState().currentIndex).toBe(0);
    s.stepPrev();
    expect(useStudioStore.getState().currentIndex).toBe(0);
    s.goLast();
    expect(useStudioStore.getState().currentIndex).toBe(3);
    s.setCurrentIndex(99);
    expect(useStudioStore.getState().currentIndex).toBe(3);
  });

  it('toggles mode, play, loop and fps', async () => {
    await openFreshProject();
    const s = useStudioStore.getState();
    s.setMode('playback');
    expect(useStudioStore.getState().mode).toBe('playback');
    s.togglePlay();
    expect(useStudioStore.getState().isPlaying).toBe(true);
    s.setMode('capture');
    expect(useStudioStore.getState().isPlaying).toBe(false);
    s.setLoop(false);
    expect(useStudioStore.getState().loop).toBe(false);
    s.setPlaybackFps(24);
    expect(useStudioStore.getState().playbackFps).toBe(24);
    expect(useStudioStore.getState().project?.fps).toBe(24);
  });

  it('toggles grid and updates onion config', async () => {
    await openFreshProject();
    useStudioStore.getState().toggleGrid();
    expect(useStudioStore.getState().project?.gridEnabled).toBe(true);
    useStudioStore.getState().setOnion({ enabled: true, prevFrames: 2 });
    expect(useStudioStore.getState().project?.onion.enabled).toBe(true);
    expect(useStudioStore.getState().project?.onion.prevFrames).toBe(2);
  });

  it('toggles reverse on and back off', async () => {
    const project = await openFreshProject();
    expect(project.reverse).toBe(false);
    useStudioStore.getState().toggleReverse();
    expect(useStudioStore.getState().project?.reverse).toBe(true);
    useStudioStore.getState().toggleReverse();
    expect(useStudioStore.getState().project?.reverse).toBe(false);
  });

  it('manages audio tracks: add, rename, gain, mute, solo, master, remove', async () => {
    await openFreshProject();
    const s = useStudioStore.getState();
    const track = await s.addTrack({
      name: 'Narration',
      startTime: 0,
      duration: 5,
      gain: 0.8,
      muted: false,
      solo: false,
      source: 'mic',
    });
    expect(track).toBeDefined();
    expect(useStudioStore.getState().tracks).toHaveLength(1);
    const id = track!.id;
    s.renameTrack(id, 'Voice');
    s.setTrackGain(id, 0.5);
    s.toggleMute(id);
    s.toggleSolo(id);
    s.setMasterVolume(0.6);
    const t = useStudioStore.getState().tracks[0];
    expect(t.name).toBe('Voice');
    expect(t.gain).toBe(0.5);
    expect(t.muted).toBe(true);
    expect(t.solo).toBe(true);
    expect(useStudioStore.getState().masterVolume).toBe(0.6);
    await s.removeTrack(id);
    expect(useStudioStore.getState().tracks).toHaveLength(0);
  });

  it('ignores actions when no project is open', async () => {
    const s = useStudioStore.getState();
    expect(
      await s.addFrame({
        blob: blob(),
        width: 1,
        height: 1,
        source: 'capture',
      }),
    ).toBeUndefined();
    s.toggleGrid();
    s.setOnion({ enabled: true });
    expect(useStudioStore.getState().project).toBeNull();
  });
});

describe('useStudioStore updatedAt persistence', () => {
  beforeEach(async () => {
    setRepository(createMemoryRepository());
    useSettingsStore.setState({
      settings: { ...DEFAULT_SETTINGS },
      loaded: true,
    });
    useStudioStore.getState().close();
    // Advance the clock on each touch so updatedAt strictly increases.
    let now = 1000;
    vi.spyOn(Date, 'now').mockImplementation(() => (now += 1000));
  });
  afterEach(() => vi.restoreAllMocks());

  async function editedAt(action: () => Promise<void> | void) {
    const before = useStudioStore.getState().project!.updatedAt;
    await action();
    const project = useStudioStore.getState().project!;
    expect(project.updatedAt).toBeGreaterThan(before);
    // The bump is also persisted, not just held in memory.
    const stored = await getRepository().getProject(project.id);
    expect(stored?.updatedAt).toBe(project.updatedAt);
  }

  it('bumps updatedAt on delete, move and audio edits', async () => {
    await openFreshProject();
    await addFrames(3);
    const id = useStudioStore.getState().frames[0].id;

    await editedAt(() => useStudioStore.getState().deleteFrame(id));
    await editedAt(() => useStudioStore.getState().moveFrame(0, 1));

    const track = await useStudioStore.getState().addTrack({
      name: 'Track',
      startTime: 0,
      duration: 1,
      gain: 1,
      muted: false,
      solo: false,
      source: 'mic',
    });
    await editedAt(() => useStudioStore.getState().toggleMute(track!.id));
    await editedAt(() => useStudioStore.getState().removeTrack(track!.id));
  });
});
