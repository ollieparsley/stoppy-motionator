import { IdbDatabase } from './idb';
import { blobToArrayBuffer } from '../blob';

/**
 * Stores large binary frame/audio blobs separately from metadata. The PRD
 * targets OPFS for these blobs; IndexedDB is used as the portable fallback that
 * works everywhere (including test environments), and an in-memory store backs
 * non-persistent contexts.
 */
export interface BlobStore {
  put(id: string, blob: Blob): Promise<void>;
  get(id: string): Promise<Blob | undefined>;
  delete(id: string): Promise<void>;
  /** Total bytes currently held, used for the storage indicator. */
  totalBytes(): Promise<number>;
  clear(): Promise<void>;
}

export class MemoryBlobStore implements BlobStore {
  private blobs = new Map<string, Blob>();

  async put(id: string, blob: Blob): Promise<void> {
    this.blobs.set(id, blob);
  }
  async get(id: string): Promise<Blob | undefined> {
    return this.blobs.get(id);
  }
  async delete(id: string): Promise<void> {
    this.blobs.delete(id);
  }
  async totalBytes(): Promise<number> {
    let total = 0;
    for (const blob of this.blobs.values()) total += blob.size;
    return total;
  }
  async clear(): Promise<void> {
    this.blobs.clear();
  }
}

interface BlobRecord {
  id: string;
  /** Stored as a raw buffer for maximum portability across IDB engines. */
  data: ArrayBuffer;
  type: string;
  size: number;
}

const BLOB_STORE = 'blobs';

export class IdbBlobStore implements BlobStore {
  constructor(private db: IdbDatabase) {}

  async put(id: string, blob: Blob): Promise<void> {
    const data = await blobToArrayBuffer(blob);
    await this.db.put<BlobRecord>(BLOB_STORE, {
      id,
      data,
      type: blob.type,
      size: blob.size,
    });
  }
  async get(id: string): Promise<Blob | undefined> {
    const rec = await this.db.get<BlobRecord>(BLOB_STORE, id);
    if (!rec) return undefined;
    return new Blob([rec.data], { type: rec.type });
  }
  async delete(id: string): Promise<void> {
    await this.db.delete(BLOB_STORE, id);
  }
  async totalBytes(): Promise<number> {
    const all = await this.db.getAll<BlobRecord>(BLOB_STORE);
    return all.reduce((sum, r) => sum + (r.size ?? 0), 0);
  }
  async clear(): Promise<void> {
    await this.db.clear(BLOB_STORE);
  }
}
