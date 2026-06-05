import { beforeEach, describe, expect, it } from 'vitest';
import {
  Repository,
  createMemoryRepository,
  createRepository,
} from './repository';
import type { AudioTrack, Frame, Project } from '../../types';
import { DEFAULT_ONION } from '../../types';

function makeProject(id: string): Project {
  return {
    id,
    name: `Project ${id}`,
    aspectRatio: '9:16',
    fps: 12,
    createdAt: 1,
    updatedAt: 1,
    gridEnabled: false,
    onion: { ...DEFAULT_ONION },
  };
}

function makeFrame(id: string, projectId: string, order: number): Frame {
  return {
    id,
    projectId,
    order,
    width: 100,
    height: 100,
    source: 'capture',
    createdAt: order,
  };
}

function makeTrack(id: string, projectId: string): AudioTrack {
  return {
    id,
    projectId,
    name: 'Track',
    startTime: 0,
    duration: 5,
    gain: 1,
    muted: false,
    solo: false,
    source: 'import',
  };
}

function blob(bytes: number): Blob {
  return new Blob([new Uint8Array(bytes)]);
}

// Run the same suite against both backends to prove parity.
describe.each([
  ['memory', () => createMemoryRepository()],
  ['indexeddb', () => createRepository(`test-${Math.random()}`)],
])('Repository (%s)', (_name, factory) => {
  let repo: Repository;

  beforeEach(async () => {
    repo = await factory();
  });

  it('saves and lists projects', async () => {
    await repo.saveProject(makeProject('a'));
    await repo.saveProject(makeProject('b'));
    const projects = await repo.listProjects();
    expect(projects.map((p) => p.id).sort()).toEqual(['a', 'b']);
    expect(await repo.getProject('a')).toMatchObject({ name: 'Project a' });
  });

  it('stores frames sorted by order with their blobs', async () => {
    await repo.saveProject(makeProject('p'));
    await repo.saveFrame(makeFrame('f2', 'p', 1), blob(10));
    await repo.saveFrame(makeFrame('f1', 'p', 0), blob(20));
    const frames = await repo.listFrames('p');
    expect(frames.map((f) => f.id)).toEqual(['f1', 'f2']);
    const stored = await repo.getFrameBlob('f1');
    expect(stored?.size).toBe(20);
  });

  it('isolates frames per project', async () => {
    await repo.saveFrame(makeFrame('f1', 'p1', 0));
    await repo.saveFrame(makeFrame('f2', 'p2', 0));
    expect(await repo.listFrames('p1')).toHaveLength(1);
  });

  it('deletes a project and cascades to frames and tracks', async () => {
    await repo.saveProject(makeProject('p'));
    await repo.saveFrame(makeFrame('f1', 'p', 0), blob(5));
    await repo.saveTrack(makeTrack('t1', 'p'), blob(5));
    await repo.deleteProject('p');
    expect(await repo.getProject('p')).toBeUndefined();
    expect(await repo.listFrames('p')).toHaveLength(0);
    expect(await repo.listTracks('p')).toHaveLength(0);
    expect(await repo.getFrameBlob('f1')).toBeUndefined();
  });

  it('tracks total storage usage from blobs', async () => {
    await repo.saveFrame(makeFrame('f1', 'p', 0), blob(100));
    await repo.saveTrack(makeTrack('t1', 'p'), blob(50));
    expect(await repo.storageUsedBytes()).toBe(150);
  });

  it('round-trips settings with defaults when empty', async () => {
    expect(await repo.getSettings()).toMatchObject({ defaultFps: 12 });
    await repo.saveSettings({
      defaultFps: 24,
      defaultGridEnabled: true,
      theme: 'dark',
      onboardingComplete: true,
    });
    expect(await repo.getSettings()).toMatchObject({
      defaultFps: 24,
      theme: 'dark',
      onboardingComplete: true,
    });
  });

  it('clears everything', async () => {
    await repo.saveProject(makeProject('p'));
    await repo.saveFrame(makeFrame('f1', 'p', 0), blob(10));
    await repo.clearAll();
    expect(await repo.listProjects()).toHaveLength(0);
    expect(await repo.storageUsedBytes()).toBe(0);
  });

  it('deletes individual frames and tracks', async () => {
    await repo.saveFrame(makeFrame('f1', 'p', 0), blob(10));
    await repo.saveTrack(makeTrack('t1', 'p'), blob(10));
    await repo.deleteFrame('f1');
    await repo.deleteTrack('t1');
    expect(await repo.listFrames('p')).toHaveLength(0);
    expect(await repo.listTracks('p')).toHaveLength(0);
  });
});

describe('createRepository fallback', () => {
  it('returns a working repository even if indexedDB is missing', async () => {
    const original = globalThis.indexedDB;
    // @ts-expect-error force the no-IndexedDB path
    delete globalThis.indexedDB;
    try {
      const repo = await createRepository('fallback');
      await repo.saveProject(makeProject('x'));
      expect(await repo.listProjects()).toHaveLength(1);
    } finally {
      globalThis.indexedDB = original;
    }
  });
});
