import { beforeEach, describe, expect, it } from 'vitest';
import { useProjectsStore } from './useProjectsStore';
import { useSettingsStore } from './useSettingsStore';
import { getRepository, setRepository } from './repository';
import { createMemoryRepository } from '../lib/storage/repository';
import { DEFAULT_SETTINGS } from '../types';

async function reset() {
  setRepository(createMemoryRepository());
  useSettingsStore.setState({
    settings: { ...DEFAULT_SETTINGS },
    loaded: true,
  });
  useProjectsStore.setState({
    projects: [],
    loaded: false,
    storage: { usedBytes: 0, quotaBytes: 0 },
  });
}

describe('useProjectsStore', () => {
  beforeEach(reset);

  it('creates and lists projects newest-first', async () => {
    const store = useProjectsStore.getState();
    const a = await store.create({
      name: 'Alpha',
      aspectRatio: '1:1',
      fps: 12,
    });
    const b = await store.create({
      name: 'Beta',
      aspectRatio: '9:16',
      fps: 12,
    });
    const projects = useProjectsStore.getState().projects;
    expect(projects[0].id).toBe(b.id);
    expect(projects[1].id).toBe(a.id);
  });

  it('loads persisted projects', async () => {
    await useProjectsStore.getState().create({
      name: 'Persisted',
      aspectRatio: '16:9',
      fps: 12,
    });
    useProjectsStore.setState({ projects: [], loaded: false });
    await useProjectsStore.getState().load();
    expect(useProjectsStore.getState().projects).toHaveLength(1);
    expect(useProjectsStore.getState().loaded).toBe(true);
  });

  it('renames a project and ignores blank names', async () => {
    const p = await useProjectsStore
      .getState()
      .create({ name: 'Old', aspectRatio: '1:1', fps: 12 });
    await useProjectsStore.getState().rename(p.id, '  New Name  ');
    expect(useProjectsStore.getState().projects[0].name).toBe('New Name');
    await useProjectsStore.getState().rename(p.id, '   ');
    expect(useProjectsStore.getState().projects[0].name).toBe('New Name');
  });

  it('duplicates a project with its frames', async () => {
    const repo = getRepository();
    const p = await useProjectsStore
      .getState()
      .create({ name: 'Src', aspectRatio: '1:1', fps: 12 });
    await repo.saveFrame(
      {
        id: 'f1',
        projectId: p.id,
        order: 0,
        width: 10,
        height: 10,
        source: 'capture',
        createdAt: 1,
      },
      new Blob([new Uint8Array(8)]),
    );
    const copy = await useProjectsStore.getState().duplicate(p.id);
    expect(copy?.name).toBe('Src (copy)');
    const copyFrames = await repo.listFrames(copy!.id);
    expect(copyFrames).toHaveLength(1);
  });

  it('removes a project', async () => {
    const p = await useProjectsStore
      .getState()
      .create({ name: 'Doomed', aspectRatio: '1:1', fps: 12 });
    await useProjectsStore.getState().remove(p.id);
    expect(useProjectsStore.getState().projects).toHaveLength(0);
  });

  it('clears all projects', async () => {
    await useProjectsStore
      .getState()
      .create({ name: 'One', aspectRatio: '1:1', fps: 12 });
    await useProjectsStore.getState().clearAll();
    expect(useProjectsStore.getState().projects).toHaveLength(0);
  });

  it('returns undefined when duplicating a missing project', async () => {
    expect(await useProjectsStore.getState().duplicate('nope')).toBeUndefined();
  });
});
