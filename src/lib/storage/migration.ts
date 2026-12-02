/**
 * Migration System
 * Handles non-destructive database schema upgrades
 */

import { STORE_DEFINITIONS, STORE_NAMES } from "./schema";
// IDBDatabase and IDBTransaction are global DOM types

export interface Migration {
  fromVersion: number;
  toVersion: number;
  description: string;
  migrate: (db: IDBDatabase, transaction: IDBTransaction) => Promise<void>;
}

export const migrations: Migration[] = [
  // Example future migration:
  // {
  //   fromVersion: 1,
  //   toVersion: 2,
  //   description: "Add tags to notes",
  //   migrate: async (db, transaction) => {
  //     // Add new index to notes store
  //     const store = transaction.objectStore("notes");
  //     if (!store.indexNames.contains("byTag")) {
  //       store.createIndex("byTag", "tags", { multiEntry: true, unique: false });
  //     }
  //   },
  // },
];

/**
 * Run migrations sequentially from current version to target version
 */
export async function runMigrations(
  db: IDBDatabase,
  currentVersion: number,
  targetVersion: number
): Promise<void> {
  if (currentVersion >= targetVersion) {
    return;
  }

  const pendingMigrations = migrations.filter(
    (m) => m.fromVersion >= currentVersion && m.toVersion <= targetVersion
  );

  for (const migration of pendingMigrations) {
    console.log(`[Migration] Running: ${migration.description} (v${migration.fromVersion} -> v${migration.toVersion})`);

    // Create a transaction for this migration
    // Note: onupgradeneeded runs in a versionchange transaction, but we can also
    // run data migrations here if needed
    await migration.migrate(
      db,
      db.transaction(STORE_NAMES, "readwrite") as unknown as IDBTransaction
    );

    console.log(`[Migration] Completed: ${migration.description}`);
  }
}

/**
 * Verify database schema matches expected version
 */
export async function verifySchema(db: IDBDatabase, expectedVersion: number): Promise<boolean> {
  // Check all stores exist
  for (const storeName of STORE_NAMES) {
    if (!db.objectStoreNames.contains(storeName)) {
      console.error(`[Schema] Missing store: ${storeName}`);
      return false;
    }
  }

  // Check version
  if (db.version !== expectedVersion) {
    console.error(`[Schema] Version mismatch: expected ${expectedVersion}, got ${db.version}`);
    return false;
  }

  return true;
}

/**
 * Log migration history to metadata store
 */
export async function logMigration(
  db: IDBDatabase,
  fromVersion: number,
  toVersion: number,
  description: string,
  success: boolean,
  error?: Error
): Promise<void> {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("metadata", "readwrite");
    const store = transaction.objectStore("metadata");

    const record = {
      key: `migration_${Date.now()}_${Math.random().toString(36).slice(2)}`,
      value: {
        fromVersion,
        toVersion,
        description,
        success,
        error: error?.message,
        timestamp: new Date().toISOString(),
      },
    };

    const request = store.put(record);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

interface MigrationEntry {
  timestamp: string;
  [key: string]: unknown;
}

interface MetadataRow {
  key?: string;
  value?: MigrationEntry;
}

/**
 * Get migration history from metadata store
 */
export async function getMigrationHistory(db: IDBDatabase): Promise<MigrationEntry[]> {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("metadata", "readonly");
    const store = transaction.objectStore("metadata");
    const request = store.getAll();

    request.onsuccess = () => {
      const all = (request.result || []) as MetadataRow[];
      const migrations = all
        .filter((r): r is MetadataRow & { value: MigrationEntry } => Boolean(r.key?.startsWith("migration_") && r.value))
        .map((r) => r.value)
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      resolve(migrations);
    };
    request.onerror = () => reject(request.error);
  });
}

/**
 * Verify data integrity after migration
 */
export async function verifyDataIntegrity(db: IDBDatabase): Promise<{
  valid: boolean;
  errors: string[];
}> {
  const errors: string[] = [];

  for (const storeName of STORE_NAMES) {
    if (!db.objectStoreNames.contains(storeName)) {
      errors.push(`Missing store: ${storeName}`);
      continue;
    }

    // Check store can be read
    try {
      const transaction = db.transaction(storeName, "readonly");
      const store = transaction.objectStore(storeName);
      const countRequest = store.count();

      await new Promise<void>((resolve, reject) => {
        countRequest.onsuccess = () => resolve();
        countRequest.onerror = () => reject(countRequest.error);
      });
    } catch (e) {
      errors.push(`Cannot read store ${storeName}: ${e}`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}