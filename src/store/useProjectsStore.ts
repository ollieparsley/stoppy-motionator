import { create } from 'zustand';
import type { Frame, Project } from '../types';
import {
  createProject,
  duplicateProjectMeta,
  type NewProjectInput,
} from '../lib/project-factory';
import { getRepository } from './repository';
import { useSettingsStore } from './useSettingsStore';
import {
  readStorageEstimate,
  type StorageEstimate,
} from '../lib/storage-quota';

interface ProjectsState {
  projects: Project[];
  loaded: boolean;
  storage: StorageEstimate;
  load: () => Promise<void>;
  refreshStorage: () => Promise<void>;
  /** Create a project, persist it, and return it (for navigation). */
  create: (input: NewProjectInput) => Promise<Project>;
  rename: (id: string, name: string) => Promise<void>;
  duplicate: (id: string) => Promise<Project | undefined>;
  remove: (id: string) => Promise<void>;
  clearAll: () => Promise<void>;
}

function sortByUpdated(projects: Project[]): Project[] {
  return [...projects].sort((a, b) => b.updatedAt - a.updatedAt);
}

export const useProjectsStore = create<ProjectsState>((set, get) => ({
  projects: [],
  loaded: false,
  storage: { usedBytes: 0, quotaBytes: 0 },

  async load() {
    const projects = await getRepository().listProjects();
    set({ projects: sortByUpdated(projects), loaded: true });
    await get().refreshStorage();
  },

  async refreshStorage() {
    set({ storage: await readStorageEstimate() });
  },

  async create(input) {
    const settings = useSettingsStore.getState().settings;
    const project = createProject(input, settings);
    await getRepository().saveProject(project);
    set({ projects: sortByUpdated([project, ...get().projects]) });
    return project;
  },

  async rename(id, name) {
    const trimmed = name.trim();
    if (!trimmed) return;
    const project = get().projects.find((p) => p.id === id);
    if (!project) return;
    const updated = { ...project, name: trimmed, updatedAt: Date.now() };
    await getRepository().saveProject(updated);
    set({
      projects: sortByUpdated(
        get().projects.map((p) => (p.id === id ? updated : p)),
      ),
    });
  },

  async duplicate(id) {
    const repo = getRepository();
    const project = get().projects.find((p) => p.id === id);
    if (!project) return undefined;
    const copy = duplicateProjectMeta(project);
    await repo.saveProject(copy);
    // Duplicate the source frames into the new project.
    const frames = await repo.listFrames(id);
    for (const frame of frames) {
      const blob = await repo.getFrameBlob(frame.id);
      const newFrame: Frame = {
        ...frame,
        id: `${copy.id}-${frame.order}`,
        projectId: copy.id,
      };
      await repo.saveFrame(newFrame, blob);
    }
    set({ projects: sortByUpdated([copy, ...get().projects]) });
    await get().refreshStorage();
    return copy;
  },

  async remove(id) {
    await getRepository().deleteProject(id);
    set({ projects: get().projects.filter((p) => p.id !== id) });
    await get().refreshStorage();
  },

  async clearAll() {
    await getRepository().clearAll();
    set({ projects: [] });
    await get().refreshStorage();
  },
}));
