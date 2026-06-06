/**
 * Minimal promise-based IndexedDB wrapper. Kept dependency-free and tiny — we
 * only need key/value object stores plus a secondary index for frames and
 * tracks by project. Exercised in tests via `fake-indexeddb`.
 */

export interface StoreSpec {
  name: string;
  keyPath: string;
  indexes?: { name: string; keyPath: string }[];
}

export class IdbDatabase {
  private constructor(private db: IDBDatabase) {}

  static async open(
    name: string,
    version: number,
    stores: StoreSpec[],
  ): Promise<IdbDatabase> {
    const idb = globalThis.indexedDB;
    if (!idb) throw new Error('IndexedDB is not available in this environment');
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = idb.open(name, version);
      req.onupgradeneeded = () => {
        const database = req.result;
        for (const spec of stores) {
          if (!database.objectStoreNames.contains(spec.name)) {
            const store = database.createObjectStore(spec.name, {
              keyPath: spec.keyPath,
            });
            for (const index of spec.indexes ?? []) {
              store.createIndex(index.name, index.keyPath);
            }
          }
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return new IdbDatabase(db);
  }

  get<T>(store: string, key: IDBValidKey): Promise<T | undefined> {
    return this.run(store, 'readonly', (s) => s.get(key));
  }

  getAll<T>(store: string): Promise<T[]> {
    return this.run(store, 'readonly', (s) => s.getAll());
  }

  getAllByIndex<T>(
    store: string,
    index: string,
    value: IDBValidKey,
  ): Promise<T[]> {
    return this.run(store, 'readonly', (s) => s.index(index).getAll(value));
  }

  put<T>(store: string, value: T): Promise<void> {
    return this.run(store, 'readwrite', (s) => s.put(value)).then(
      () => undefined,
    );
  }

  delete(store: string, key: IDBValidKey): Promise<void> {
    return this.run(store, 'readwrite', (s) => s.delete(key)).then(
      () => undefined,
    );
  }

  clear(store: string): Promise<void> {
    return this.run(store, 'readwrite', (s) => s.clear()).then(() => undefined);
  }

  private run<T>(
    store: string,
    mode: IDBTransactionMode,
    op: (s: IDBObjectStore) => IDBRequest,
  ): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const tx = this.db.transaction(store, mode);
      const req = op(tx.objectStore(store));
      req.onsuccess = () => resolve(req.result as T);
      req.onerror = () => reject(req.error);
    });
  }
}
