/**
 * Low-level IndexedDB wrapper
 * Provides a promise-based API over native IndexedDB
 */

export interface IDBConfig {
  name: string;
  version: number;
  onUpgrade?: (db: IDBDatabase, oldVersion: number, newVersion: number, transaction: IDBTransaction) => void;
}

export interface IDBStoreConfig {
  name: string;
  keyPath: string | string[];
  indexes?: IDBIndexConfig[];
}

export interface IDBIndexConfig {
  name: string;
  keyPath: string | string[];
  unique?: boolean;
  multiEntry?: boolean;
}

export interface IDBTransactionOptions {
  mode?: IDBTransactionMode;
  stores: string | string[];
}

export class IDBWrapper {
  private db: IDBDatabase | null = null;
  private config: IDBConfig;
  private dbPromise: Promise<IDBDatabase> | null = null;

  constructor(config: IDBConfig) {
    this.config = config;
  }

  async open(): Promise<IDBDatabase> {
    if (this.db) return this.db;
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(this.config.name, this.config.version);

      request.onerror = () => {
        this.dbPromise = null;
        reject(request.error);
      };

      request.onsuccess = () => {
        this.db = request.result;
        resolve(this.db);
      };

      request.onupgradeneeded = (event) => {
        const db = request.result;
        const oldVersion = event.oldVersion ?? 0;
        const newVersion = event.newVersion ?? 0;
        const transaction = request.transaction!;

        if (this.config.onUpgrade) {
          this.config.onUpgrade(db, oldVersion, newVersion, transaction);
        }
      };
    });

    return this.dbPromise;
  }

  async close(): Promise<void> {
    if (this.db) {
      this.db.close();
      this.db = null;
      this.dbPromise = null;
    }
  }

  getDB(): IDBDatabase | null {
    return this.db;
  }

  async transaction<T>(
    stores: string | string[],
    mode: IDBTransactionMode,
    callback: (transaction: IDBTransaction) => Promise<T>
  ): Promise<T> {
    const db = await this.open();
    const transaction = db.transaction(stores, mode);

    return new Promise((resolve, reject) => {
      const promise = callback(transaction);

      Promise.resolve(promise).then(
        (result) => {
          transaction.oncomplete = () => resolve(result);
          transaction.onerror = () => reject(transaction.error);
          transaction.onabort = () => reject(transaction.error);
        },
        (error) => {
          transaction.onerror = () => reject(error);
          transaction.onabort = () => reject(transaction.error);
        }
      );
    });
  }

  async get<T>(storeName: string, key: IDBValidKey): Promise<T | undefined> {
    return this.transaction(storeName, "readonly", async (tx) => {
      const store = tx.objectStore(storeName);
      const request = store.get(key);
      return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    });
  }

  async put<T>(storeName: string, value: T): Promise<IDBValidKey> {
    return this.transaction(storeName, "readwrite", async (tx) => {
      const store = tx.objectStore(storeName);
      const request = store.put(value);
      return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    });
  }

  async delete(storeName: string, key: IDBValidKey): Promise<void> {
    return this.transaction(storeName, "readwrite", async (tx) => {
      const store = tx.objectStore(storeName);
      const request = store.delete(key);
      return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    });
  }

  async getAll<T>(storeName: string): Promise<T[]> {
    return this.transaction(storeName, "readonly", async (tx) => {
      const store = tx.objectStore(storeName);
      const request = store.getAll();
      return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    });
  }

  async getAllByIndex<T>(
    storeName: string,
    indexName: string,
    query?: IDBKeyRange
  ): Promise<T[]> {
    return this.transaction(storeName, "readonly", async (tx) => {
      const store = tx.objectStore(storeName);
      const index = store.index(indexName);
      const request = query ? index.getAll(query) : index.getAll();
      return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    });
  }

  async count(storeName: string, query?: IDBKeyRange): Promise<number> {
    return this.transaction(storeName, "readonly", async (tx) => {
      const store = tx.objectStore(storeName);
      const request = query ? store.count(query) : store.count();
      return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    });
  }

  async clear(storeName: string): Promise<void> {
    return this.transaction(storeName, "readwrite", async (tx) => {
      const store = tx.objectStore(storeName);
      const request = store.clear();
      return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    });
  }

  // Cursor-based iteration for large datasets
  async iterate<T>(
    storeName: string,
    callback: (value: T, cursor: IDBCursorWithValue) => void | boolean,
    options?: { index?: string; query?: IDBKeyRange; direction?: IDBCursorDirection }
  ): Promise<void> {
    return this.transaction(storeName, "readonly", async (tx) => {
      const store = tx.objectStore(storeName);
      const source = options?.index ? store.index(options.index) : store;
      const request = source.openCursor(options?.query, options?.direction || "next");

      return new Promise((resolve, reject) => {
        request.onsuccess = (event) => {
          const cursor = (event.target as IDBRequest).result;
          if (cursor) {
            const shouldContinue = callback(cursor.value, cursor);
            if (shouldContinue !== false) {
              cursor.continue();
            } else {
              resolve();
            }
          } else {
            resolve();
          }
        };
        request.onerror = () => reject(request.error);
      });
    });
  }
}

// Singleton instance for the app database
let dbInstance: IDBWrapper | null = null;

export function getDB(config?: IDBConfig): IDBWrapper {
  if (!dbInstance && config) {
    dbInstance = new IDBWrapper(config);
  }
  if (!dbInstance) {
    throw new Error("Database not initialized. Call getDB(config) first.");
  }
  return dbInstance;
}

export function resetDB(): void {
  dbInstance = null;
}