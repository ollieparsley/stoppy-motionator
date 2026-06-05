import type { AudioTrack, Frame, GlobalSettings, Project } from '../../types';
import { DEFAULT_SETTINGS } from '../../types';
import { IdbDatabase, type StoreSpec } from './idb';
import { IdbBlobStore, MemoryBlobStore, type BlobStore } from './blob-store';

/**
 * Backend for storing structured metadata records. Both an IndexedDB-backed
 * implementation (production) and an in-memory one (tests / non-persistent
 * contexts) satisfy it, so the Repository logic stays identical across both.
 */
export interface MetaBackend {
  getAll<T>(store: string): Promise<T[]>;
  getAllByIndex<T>(store: string, index: string, value: string): Promise<T[]>;
  get<T>(store: string, key: string): Promise<T | undefined>;
  put<T>(store: string, value: T): Promise<void>;
  delete(store: string, key: string): Promise<void>;
  clear(store: string): Promise<void>;
}

export const STORES = {
  projects: 'projects',
  frames: 'frames',
  tracks: 'audioTracks',
  settings: 'settings',
} as const;

const SETTINGS_KEY = 'global';

const STORE_SPECS: StoreSpec[] = [
  { name: STORES.projects, keyPath: 'id' },
  {
    name: STORES.frames,
    keyPath: 'id',
    indexes: [{ name: 'projectId', keyPath: 'projectId' }],
  },
  {
    name: STORES.tracks,
    keyPath: 'id',
    indexes: [{ name: 'projectId', keyPath: 'projectId' }],
  },
  { name: STORES.settings, keyPath: 'id' },
  { name: 'blobs', keyPath: 'id' },
];

interface SettingsRecord extends GlobalSettings {
  id: string;
}

/**
 * Local-first data access layer. Combines structured metadata with a blob
 * store for frame/audio binaries and exposes the operations the Zustand stores
 * need. All writes are immediate (auto-save, PRD §4.1).
 */
export class Repository {
  constructor(
    private meta: MetaBackend,
    readonly blobs: BlobStore,
  ) {}

  // --- Projects -----------------------------------------------------------
  listProjects(): Promise<Project[]> {
    return this.meta.getAll<Project>(STORES.projects);
  }
  getProject(id: string): Promise<Project | undefined> {
    return this.meta.get<Project>(STORES.projects, id);
  }
  saveProject(project: Project): Promise<void> {
    return this.meta.put(STORES.projects, project);
  }
  async deleteProject(id: string): Promise<void> {
    const [frames, tracks] = await Promise.all([
      this.listFrames(id),
      this.listTracks(id),
    ]);
    await Promise.all([
      ...frames.map((f) => this.deleteFrame(f.id)),
      ...tracks.map((t) => this.deleteTrack(t.id)),
    ]);
    await this.meta.delete(STORES.projects, id);
  }

  // --- Frames -------------------------------------------------------------
  async listFrames(projectId: string): Promise<Frame[]> {
    const frames = await this.meta.getAllByIndex<Frame>(
      STORES.frames,
      'projectId',
      projectId,
    );
    return frames.sort((a, b) => a.order - b.order);
  }
  async saveFrame(frame: Frame, blob?: Blob): Promise<void> {
    if (blob) await this.blobs.put(frame.id, blob);
    await this.meta.put(STORES.frames, frame);
  }
  getFrameBlob(id: string): Promise<Blob | undefined> {
    return this.blobs.get(id);
  }
  async deleteFrame(id: string): Promise<void> {
    await this.blobs.delete(id);
    await this.meta.delete(STORES.frames, id);
  }

  // --- Audio tracks -------------------------------------------------------
  listTracks(projectId: string): Promise<AudioTrack[]> {
    return this.meta.getAllByIndex<AudioTrack>(
      STORES.tracks,
      'projectId',
      projectId,
    );
  }
  async saveTrack(track: AudioTrack, blob?: Blob): Promise<void> {
    if (blob) await this.blobs.put(track.id, blob);
    await this.meta.put(STORES.tracks, track);
  }
  getTrackBlob(id: string): Promise<Blob | undefined> {
    return this.blobs.get(id);
  }
  async deleteTrack(id: string): Promise<void> {
    await this.blobs.delete(id);
    await this.meta.delete(STORES.tracks, id);
  }

  // --- Settings -----------------------------------------------------------
  async getSettings(): Promise<GlobalSettings> {
    const rec = await this.meta.get<SettingsRecord>(
      STORES.settings,
      SETTINGS_KEY,
    );
    if (!rec) return { ...DEFAULT_SETTINGS };
    const { id: _id, ...settings } = rec;
    return settings;
  }
  saveSettings(settings: GlobalSettings): Promise<void> {
    return this.meta.put<SettingsRecord>(STORES.settings, {
      id: SETTINGS_KEY,
      ...settings,
    });
  }

  // --- Storage ------------------------------------------------------------
  storageUsedBytes(): Promise<number> {
    return this.blobs.totalBytes();
  }
  /** Sum of stored bytes attributed to a single project (frames + audio). */
  async projectBytes(projectId: string): Promise<number> {
    const [frames, tracks] = await Promise.all([
      this.listFrames(projectId),
      this.listTracks(projectId),
    ]);
    const frameBytes = frames.reduce((sum, f) => sum + (f.bytes ?? 0), 0);
    const trackBytes = tracks.reduce((sum, t) => sum + (t.bytes ?? 0), 0);
    return frameBytes + trackBytes;
  }
  async clearAll(): Promise<void> {
    await Promise.all([
      this.meta.clear(STORES.projects),
      this.meta.clear(STORES.frames),
      this.meta.clear(STORES.tracks),
      this.blobs.clear(),
    ]);
  }
}

/** In-memory MetaBackend for tests and environments without IndexedDB. */
export class MemoryMetaBackend implements MetaBackend {
  private stores = new Map<string, Map<string, unknown>>();

  private store(name: string): Map<string, unknown> {
    let s = this.stores.get(name);
    if (!s) {
      s = new Map();
      this.stores.set(name, s);
    }
    return s;
  }
  async getAll<T>(store: string): Promise<T[]> {
    return [...this.store(store).values()] as T[];
  }
  async getAllByIndex<T>(
    store: string,
    index: string,
    value: string,
  ): Promise<T[]> {
    return (await this.getAll<Record<string, unknown>>(store)).filter(
      (r) => r[index] === value,
    ) as T[];
  }
  async get<T>(store: string, key: string): Promise<T | undefined> {
    return this.store(store).get(key) as T | undefined;
  }
  async put<T>(store: string, value: T): Promise<void> {
    const id = (value as { id: string }).id;
    this.store(store).set(id, value);
  }
  async delete(store: string, key: string): Promise<void> {
    this.store(store).delete(key);
  }
  async clear(store: string): Promise<void> {
    this.store(store).clear();
  }
}

class IdbMetaBackend implements MetaBackend {
  constructor(private db: IdbDatabase) {}
  getAll<T>(store: string) {
    return this.db.getAll<T>(store);
  }
  getAllByIndex<T>(store: string, index: string, value: string) {
    return this.db.getAllByIndex<T>(store, index, value);
  }
  get<T>(store: string, key: string) {
    return this.db.get<T>(store, key);
  }
  put<T>(store: string, value: T) {
    return this.db.put<T>(store, value);
  }
  delete(store: string, key: string) {
    return this.db.delete(store, key);
  }
  clear(store: string) {
    return this.db.clear(store);
  }
}

/** Build an in-memory repository (no persistence). */
export function createMemoryRepository(): Repository {
  return new Repository(new MemoryMetaBackend(), new MemoryBlobStore());
}

/**
 * Build the best repository available: IndexedDB-backed when supported,
 * otherwise an in-memory store so the app still runs (without persistence).
 */
export async function createRepository(
  dbName = 'stoppy-motionator',
): Promise<Repository> {
  if (!globalThis.indexedDB) return createMemoryRepository();
  try {
    const db = await IdbDatabase.open(dbName, 1, STORE_SPECS);
    return new Repository(new IdbMetaBackend(db), new IdbBlobStore(db));
  } catch {
    return createMemoryRepository();
  }
}
