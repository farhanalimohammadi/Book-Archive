/**
 * IndexedDB Schema Definition
 * Defines the database version, object stores, and indexes
 */

import { IDBWrapper, IDBIndexConfig } from "./idb";

export const DB_NAME = "books-reader";
export const DB_VERSION = 1;

/**
 * Key format constants
 */
export const KEY_SEPARATOR = "::";

export function makePageKey(bookId: string, sectionId: string, pageId: string): string {
  return `${bookId}${KEY_SEPARATOR}${sectionId}${KEY_SEPARATOR}${pageId}`;
}

export function makeSectionKey(bookId: string, sectionId: string): string {
  return `${bookId}${KEY_SEPARATOR}${sectionId}`;
}

export function parsePageKey(key: string): { bookId: string; sectionId: string; pageId: string } | null {
  const parts = key.split(KEY_SEPARATOR);
  if (parts.length !== 3) return null;
  return { bookId: parts[0], sectionId: parts[1], pageId: parts[2] };
}

export function parseSectionKey(key: string): { bookId: string; sectionId: string } | null {
  const parts = key.split(KEY_SEPARATOR);
  if (parts.length !== 2) return null;
  return { bookId: parts[0], sectionId: parts[1] };
}

/**
 * Store definitions
 */
export interface StoreDefinition {
  name: string;
  keyPath: string | string[];
  indexes: IDBIndexConfig[];
  autoIncrement?: boolean;
}

export const STORE_DEFINITIONS: StoreDefinition[] = [
  {
    name: "notes",
    keyPath: "id",
    indexes: [
      { name: "byPage", keyPath: ["bookId", "sectionId", "pageId"], unique: false },
      { name: "byUpdatedAt", keyPath: "updatedAt", unique: false },
    ],
  },
  {
    name: "highlights",
    keyPath: "id",
    indexes: [
      { name: "byPage", keyPath: ["bookId", "sectionId", "pageId"], unique: false },
      { name: "byUpdatedAt", keyPath: "updatedAt", unique: false },
    ],
  },
  {
    name: "bookmarks",
    keyPath: "id",
    indexes: [
      { name: "byPage", keyPath: ["bookId", "sectionId", "pageId"], unique: false },
      { name: "byUpdatedAt", keyPath: "updatedAt", unique: false },
    ],
  },
  {
    name: "readPages",
    keyPath: ["bookId", "sectionId", "pageId"],
    indexes: [
      { name: "byReadAt", keyPath: "readAt", unique: false },
    ],
  },
  {
    name: "readingPosition",
    keyPath: ["bookId", "sectionId"],
    indexes: [
      { name: "byUpdatedAt", keyPath: "updatedAt", unique: false },
    ],
  },
  {
    name: "settings",
    keyPath: "key",
    indexes: [],
  },
  {
    name: "metadata",
    keyPath: "key",
    indexes: [],
  },
];

export const STORE_NAMES = STORE_DEFINITIONS.map((s) => s.name) as [
  "notes",
  "highlights",
  "bookmarks",
  "readPages",
  "readingPosition",
  "settings",
  "metadata"
];

/**
 * Create the onUpgrade handler for IDBWrapper
 */
export function createOnUpgradeHandler(): (
  db: IDBDatabase,
  oldVersion: number,
  newVersion: number,
  transaction: IDBTransaction
) => void {
  return (db, oldVersion, newVersion, transaction) => {
    console.log(`[IDB] Upgrading database from v${oldVersion} to v${newVersion}`);

    for (const storeDef of STORE_DEFINITIONS) {
      let store: IDBObjectStore;

      if (oldVersion === 0 || !db.objectStoreNames.contains(storeDef.name)) {
        // Create new store
        store = db.createObjectStore(storeDef.name, {
          keyPath: storeDef.keyPath,
          autoIncrement: false,
        });
      } else {
        store = transaction.objectStore(storeDef.name);
      }

      // Create indexes
      for (const indexDef of storeDef.indexes) {
        try {
          if (!store.indexNames.contains(indexDef.name)) {
            store.createIndex(indexDef.name, indexDef.keyPath, {
              unique: indexDef.unique,
              multiEntry: indexDef.multiEntry,
            });
          }
        } catch (e) {
          console.warn(`[IDB] Index ${indexDef.name} on ${storeDef.name} already exists or failed:`, e);
        }
      }
    }

    // Log migration
    const metadataStore = transaction.objectStore("metadata");
    metadataStore.put({
      key: "lastMigration",
      value: {
        fromVersion: oldVersion,
        toVersion: newVersion,
        timestamp: new Date().toISOString(),
      },
    });
  };
}

/**
 * Initialize the database with the schema
 */
export async function initDB(wrapper: { open: () => Promise<IDBDatabase> }): Promise<IDBDatabase> {
  return wrapper.open();
}