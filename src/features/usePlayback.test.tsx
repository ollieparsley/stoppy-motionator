import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, act } from '@testing-library/react';
import { usePlayback } from './usePlayback';
import { resetStores } from '../test/render';
import { getRepository } from '../store/repository';
import { useStudioStore } from '../store/useStudioStore';
import { createProject } from '../lib/project-factory';
import { DEFAULT_SETTINGS } from '../types';

function Harness() {
  usePlayback();
  return null;
}

async function openWithFrames(n: number, fps = 10) {
  const project = createProject(
    { name: 'Playback', aspectRatio: '1:1', fps },
    DEFAULT_SETTINGS,
  );
  await getRepository().saveProject(project);
  for (let i = 0; i < n; i++) {
    await getRepository().saveFrame(
      {
        id: `${project.id}-f${i}`,
        projectId: project.id,
        order: i,
        width: 10,
        height: 10,
        source: 'capture',
        createdAt: i,
        bytes: 10,
      },
      new Blob([new Uint8Array(10)]),
    );
  }
  await useStudioStore.getState().open(project.id);
}

describe('usePlayback', () => {
  beforeEach(async () => {
    resetStores();
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('advances frames at the playback fps while playing', async () => {
    await openWithFrames(4, 10); // 100ms per frame
    useStudioStore.getState().goFirst();
    useStudioStore.getState().setPlaying(true);
    render(<Harness />);

    expect(useStudioStore.getState().currentIndex).toBe(0);
    act(() => vi.advanceTimersByTime(100));
    expect(useStudioStore.getState().currentIndex).toBe(1);
    act(() => vi.advanceTimersByTime(200));
    expect(useStudioStore.getState().currentIndex).toBe(3);
  });

  it('loops back to the start past the final frame', async () => {
    await openWithFrames(2, 10);
    useStudioStore.getState().goFirst();
    useStudioStore.getState().setLoop(true);
    useStudioStore.getState().setPlaying(true);
    render(<Harness />);

    act(() => vi.advanceTimersByTime(100)); // → frame 1 (last)
    act(() => vi.advanceTimersByTime(100)); // → wraps to 0
    expect(useStudioStore.getState().currentIndex).toBe(0);
    expect(useStudioStore.getState().isPlaying).toBe(true);
  });

  it('stops at the last frame when not looping', async () => {
    await openWithFrames(2, 10);
    useStudioStore.getState().goFirst();
    useStudioStore.getState().setLoop(false);
    useStudioStore.getState().setPlaying(true);
    render(<Harness />);

    act(() => vi.advanceTimersByTime(100)); // → frame 1 (last)
    act(() => vi.advanceTimersByTime(100)); // → should stop
    expect(useStudioStore.getState().currentIndex).toBe(1);
    expect(useStudioStore.getState().isPlaying).toBe(false);
  });

  it('does nothing when paused', async () => {
    await openWithFrames(3, 10);
    useStudioStore.getState().goFirst();
    useStudioStore.getState().setPlaying(false);
    render(<Harness />);
    act(() => vi.advanceTimersByTime(500));
    expect(useStudioStore.getState().currentIndex).toBe(0);
  });
});
