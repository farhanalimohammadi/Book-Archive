/**
 * High-level Storage API
 * Provides type-safe CRUD operations for all IndexedDB stores
 */

import { getDB } from "./idb";
import {
  DB_NAME,
  DB_VERSION,
  createOnUpgradeHandler,
  makePageKey,
  makeSectionKey,
  parsePageKey,
  parseSectionKey,
  STORE_NAMES,
} from "./schema";
import { saveState } from "./state";

// ============================================================================
// Types
// ============================================================================

export interface BaseRecord {
  id: string;
  createdAt: number;
  updatedAt: number;
}

export interface Note extends BaseRecord {
  bookId: string;
  sectionId: string;
  pageId: string;
  content: string;
  position?: { start: number; end: number }; // Character offset in page
}

export interface NoteInput {
  bookId: string;
  sectionId: string;
  pageId: string;
  content: string;
  position?: { start: number; end: number };
}

export interface NoteFilter {
  bookId?: string;
  sectionId?: string;
  pageId?: string;
  limit?: number;
  offset?: number;
  orderBy?: "updatedAt" | "createdAt";
  orderDir?: "asc" | "desc";
}

export interface Highlight extends BaseRecord {
  bookId: string;
  sectionId: string;
  pageId: string;
  quote: string;
  startOffset: number;
  endOffset: number;
  beforeContext: string;
  afterContext: string;
  color: string; // hex color
  pageIdRef: string; // stable page ID reference
}

export interface HighlightInput {
  bookId: string;
  sectionId: string;
  pageId: string;
  quote: string;
  startOffset: number;
  endOffset: number;
  beforeContext: string;
  afterContext: string;
  color: string;
  pageIdRef: string;
}

export interface HighlightFilter {
  bookId?: string;
  sectionId?: string;
  pageId?: string;
  limit?: number;
  offset?: number;
  orderBy?: "updatedAt" | "createdAt";
  orderDir?: "asc" | "desc";
}

export interface Bookmark extends BaseRecord {
  bookId: string;
  sectionId: string;
  pageId: string;
  label?: string;
}

export interface BookmarkInput {
  bookId: string;
  sectionId: string;
  pageId: string;
  label?: string;
}

export interface BookmarkFilter {
  bookId?: string;
  sectionId?: string;
  pageId?: string;
  limit?: number;
  offset?: number;
  orderBy?: "updatedAt" | "createdAt";
  orderDir?: "asc" | "desc";
}

export interface ReadPage extends BaseRecord {
  bookId: string;
  sectionId: string;
  pageId: string;
  readAt: number;
}

export interface ReadingPosition extends BaseRecord {
  bookId: string;
  sectionId: string;
  pageId: string;
  scrollY: number;
  percent: number;
}

export interface ReadingPositionInput {
  bookId: string;
  sectionId: string;
  pageId: string;
  scrollY: number;
  percent: number;
}

export interface SettingValue {
  key: string;
  value: unknown;
  updatedAt: number;
}

// ============================================================================
// Helpers
// ============================================================================

function generateId(): string {
  return `${Date.now()}-${crypto.randomUUID()}`;
}

function now(): number {
  return Date.now();
}

async function getDBInstance() {
  const { getDB } = await import("./idb");
  return getDB({
    name: DB_NAME,
    version: DB_VERSION,
    onUpgrade: createOnUpgradeHandler(),
  });
}

function assertClientSide(): void {
  if (typeof window === "undefined") {
    throw new Error("IndexedDB operations can only run in browser environment");
  }
}

// ============================================================================
// Internal DB Operations (low-level) - Exported for use by export/import
// ============================================================================

export async function dbGet<T = unknown>(storeName: string, key: IDBValidKey): Promise<T | undefined> {
  assertClientSide();
  const db = await getDBInstance();
  return db.get(storeName, key) as Promise<T | undefined>;
}

export async function dbPut<T = unknown>(storeName: string, value: T): Promise<IDBValidKey> {
  assertClientSide();
  const db = await getDBInstance();
  return db.put(storeName, value);
}

export async function dbDelete(storeName: string, key: IDBValidKey): Promise<void> {
  assertClientSide();
  const db = await getDBInstance();
  return db.delete(storeName, key);
}

export async function dbGetAll<T = unknown>(storeName: string): Promise<T[]> {
  assertClientSide();
  const db = await getDBInstance();
  return db.getAll(storeName) as Promise<T[]>;
}

export async function dbGetAllByIndex<T = unknown>(
  storeName: string,
  indexName: string,
  query?: IDBKeyRange
): Promise<T[]> {
  assertClientSide();
  const db = await getDBInstance();
  return db.getAllByIndex(storeName, indexName, query) as Promise<T[]>;
}

export async function dbCount(storeName: string, query?: IDBKeyRange): Promise<number> {
  assertClientSide();
  const db = await getDBInstance();
  return db.count(storeName, query);
}

// ============================================================================
// Save State Integration
// ============================================================================

async function withSaveState<T>(operation: () => Promise<T>): Promise<T> {
  saveState.set("saving");
  try {
    const result = await operation();
    saveState.set("saved");
    return result;
  } catch (e) {
    saveState.set("failed", e instanceof Error ? e.message : String(e));
    throw e;
  }
}

// ============================================================================
// Notes API
// ============================================================================

export async function createNote(input: NoteInput): Promise<Note> {
  return withSaveState(async () => {
    const now_ = now();
    const note: Note = {
      id: generateId(),
      ...input,
      createdAt: now_,
      updatedAt: now_,
    };
    await dbPut("notes", note);
    return note;
  });
}

export async function getNote(id: string): Promise<Note | null> {
  const note = await dbGet<Note>("notes", id);
  return note || null;
}

export async function updateNote(id: string, data: Partial<NoteInput>): Promise<Note> {
  return withSaveState(async () => {
    const existing = await getNote(id);
    if (!existing) throw new Error(`Note ${id} not found`);
    const updated: Note = {
      ...existing,
      ...data,
      updatedAt: now(),
    };
    await dbPut("notes", updated);
    return updated;
  });
}

export async function deleteNote(id: string): Promise<void> {
  return withSaveState(async () => {
    await dbDelete("notes", id);
  });
}

export async function getNotes(filter: NoteFilter = {}): Promise<Note[]> {
  const { bookId, sectionId, pageId, limit = 100, offset = 0, orderBy = "updatedAt", orderDir = "desc" } = filter;

  let notes: Note[];

  if (bookId && sectionId && pageId) {
    // Use composite index for exact page
    notes = await dbGetAllByIndex("notes", "byPage", IDBKeyRange.only([bookId, sectionId, pageId]));
  } else if (bookId && sectionId) {
    // Query by page index range for section
    const range = IDBKeyRange.bound(
      [bookId, sectionId, ""],
      [bookId, sectionId, "￿"]
    );
    notes = await dbGetAllByIndex("notes", "byPage", range);
  } else if (bookId) {
    const range = IDBKeyRange.bound(
      [bookId, "", ""],
      [bookId, "￿", "￿"]
    );
    notes = await dbGetAllByIndex("notes", "byPage", range);
  } else {
    notes = await dbGetAll("notes");
  }

  // Sort
  notes.sort((a, b) => {
    const aVal = a[orderBy];
    const bVal = b[orderBy];
    return orderDir === "asc" ? aVal - bVal : bVal - aVal;
  });

  return notes.slice(offset, offset + limit);
}

export async function getNotesByPage(bookId: string, sectionId: string, pageId: string): Promise<Note[]> {
  return getNotes({ bookId, sectionId, pageId });
}

// ============================================================================
// Highlights API
// ============================================================================

export async function createHighlight(input: HighlightInput): Promise<Highlight> {
  return withSaveState(async () => {
    const now_ = now();
    const highlight: Highlight = {
      id: generateId(),
      ...input,
      createdAt: now_,
      updatedAt: now_,
    };
    await dbPut("highlights", highlight);
    return highlight;
  });
}

export async function getHighlight(id: string): Promise<Highlight | null> {
  const highlight = await dbGet<Highlight>("highlights", id);
  return highlight || null;
}

export async function updateHighlight(id: string, data: Partial<HighlightInput>): Promise<Highlight> {
  return withSaveState(async () => {
    const existing = await getHighlight(id);
    if (!existing) throw new Error(`Highlight ${id} not found`);
    const updated: Highlight = {
      ...existing,
      ...data,
      updatedAt: now(),
    };
    await dbPut("highlights", updated);
    return updated;
  });
}

export async function deleteHighlight(id: string): Promise<void> {
  return withSaveState(async () => {
    await dbDelete("highlights", id);
  });
}

export async function getHighlights(filter: HighlightFilter = {}): Promise<Highlight[]> {
  const { bookId, sectionId, pageId, limit = 100, offset = 0, orderBy = "updatedAt", orderDir = "desc" } = filter;

  let highlights: Highlight[];

  if (bookId && sectionId && pageId) {
    highlights = await dbGetAllByIndex("highlights", "byPage", IDBKeyRange.only([bookId, sectionId, pageId]));
  } else if (bookId && sectionId) {
    const range = IDBKeyRange.bound(
      [bookId, sectionId, ""],
      [bookId, sectionId, "￿"]
    );
    highlights = await dbGetAllByIndex("highlights", "byPage", range);
  } else if (bookId) {
    const range = IDBKeyRange.bound(
      [bookId, "", ""],
      [bookId, "￿", "￿"]
    );
    highlights = await dbGetAllByIndex("highlights", "byPage", range);
  } else {
    highlights = await dbGetAll("highlights");
  }

  highlights.sort((a, b) => {
    const aVal = a[orderBy];
    const bVal = b[orderBy];
    return orderDir === "asc" ? aVal - bVal : bVal - aVal;
  });

  return highlights.slice(offset, offset + limit);
}

export async function getHighlightsByPage(bookId: string, sectionId: string, pageId: string): Promise<Highlight[]> {
  return getHighlights({ bookId, sectionId, pageId });
}

// ============================================================================
// Bookmarks API
// ============================================================================

export async function createBookmark(input: BookmarkInput): Promise<Bookmark> {
  return withSaveState(async () => {
    const now_ = now();
    const bookmark: Bookmark = {
      id: generateId(),
      ...input,
      createdAt: now_,
      updatedAt: now_,
    };
    await dbPut("bookmarks", bookmark);
    return bookmark;
  });
}

export async function getBookmark(id: string): Promise<Bookmark | null> {
  const bookmark = await dbGet<Bookmark>("bookmarks", id);
  return bookmark || null;
}

export async function getBookmarkByPage(bookId: string, sectionId: string, pageId: string): Promise<Bookmark | null> {
  const bookmarks = await dbGetAllByIndex<Bookmark>("bookmarks", "byPage", IDBKeyRange.only([bookId, sectionId, pageId]));
  return bookmarks[0] || null;
}

export async function deleteBookmark(id: string): Promise<void> {
  return withSaveState(async () => {
    await dbDelete("bookmarks", id);
  });
}

export async function updateBookmark(id: string, data: Partial<BookmarkInput>): Promise<Bookmark> {
  return withSaveState(async () => {
    const existing = await getBookmark(id);
    if (!existing) throw new Error(`Bookmark ${id} not found`);
    const updated: Bookmark = {
      ...existing,
      ...data,
      updatedAt: now(),
    };
    await dbPut("bookmarks", updated);
    return updated;
  });
}

export async function getBookmarks(filter: BookmarkFilter = {}): Promise<Bookmark[]> {
  const { bookId, sectionId, pageId, limit = 100, offset = 0, orderBy = "updatedAt", orderDir = "desc" } = filter;

  let bookmarks: Bookmark[];

  if (bookId && sectionId && pageId) {
    bookmarks = await dbGetAllByIndex("bookmarks", "byPage", IDBKeyRange.only([bookId, sectionId, pageId]));
  } else if (bookId && sectionId) {
    const range = IDBKeyRange.bound(
      [bookId, sectionId, ""],
      [bookId, sectionId, "￿"]
    );
    bookmarks = await dbGetAllByIndex("bookmarks", "byPage", range);
  } else if (bookId) {
    const range = IDBKeyRange.bound(
      [bookId, "", ""],
      [bookId, "￿", "￿"]
    );
    bookmarks = await dbGetAllByIndex("bookmarks", "byPage", range);
  } else {
    bookmarks = await dbGetAll("bookmarks");
  }

  bookmarks.sort((a, b) => {
    const aVal = a[orderBy];
    const bVal = b[orderBy];
    return orderDir === "asc" ? aVal - bVal : bVal - aVal;
  });

  return bookmarks.slice(offset, offset + limit);
}

export async function getBookmarksByPage(bookId: string, sectionId: string, pageId: string): Promise<Bookmark[]> {
  return getBookmarks({ bookId, sectionId, pageId });
}

// ============================================================================
// Read Pages API
// ============================================================================

export async function markPageRead(bookId: string, sectionId: string, pageId: string): Promise<void> {
  return withSaveState(async () => {
    const key = [bookId, sectionId, pageId];
    const existing = await dbGet("readPages", key);
    if (!existing) {
      await dbPut("readPages", {
        bookId,
        sectionId,
        pageId,
        readAt: now(),
      });
    }
  });
}

export async function isPageRead(bookId: string, sectionId: string, pageId: string): Promise<boolean> {
  const key = [bookId, sectionId, pageId];
  const existing = await dbGet("readPages", key);
  return !!existing;
}

export async function getReadPages(bookId: string, sectionId: string): Promise<string[]> {
  const records = await dbGetAll<ReadPage>("readPages");
  return records
    .filter((r) => r.bookId === bookId && r.sectionId === sectionId)
    .map((r) => r.pageId);
}

// ============================================================================
// Reading Position API
// ============================================================================

export async function saveReadingPosition(input: ReadingPositionInput): Promise<void> {
  return withSaveState(async () => {
    const key = [input.bookId, input.sectionId];
    const existing = await dbGet<ReadingPosition>("readingPosition", key);
    const now_ = now();
    await dbPut("readingPosition", {
      ...input,
      updatedAt: existing ? existing.updatedAt : now_,
      createdAt: existing ? existing.createdAt : now_,
    });
  });
}

export async function getReadingPosition(bookId: string, sectionId: string): Promise<ReadingPosition | null> {
  const key = [bookId, sectionId];
  const result = await dbGet<ReadingPosition>("readingPosition", key);
  return result || null;
}

export async function getAllReadingPositions(bookId?: string): Promise<ReadingPosition[]> {
  const records = await dbGetAll<ReadingPosition>("readingPosition");
  const filtered = bookId ? records.filter((r) => r.bookId === bookId) : records;
  return filtered.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function deleteReadingPosition(bookId: string, sectionId?: string): Promise<void> {
  return withSaveState(async () => {
    if (sectionId) {
      await dbDelete("readingPosition", [bookId, sectionId]);
      return;
    }
    const records = await getAllReadingPositions(bookId);
    await Promise.all(records.map((r) => dbDelete("readingPosition", [r.bookId, r.sectionId])));
  });
}

// ============================================================================
// Settings API
// ============================================================================

export async function getSetting<T = unknown>(key: string): Promise<T | undefined> {
  const record = await dbGet<SettingValue>("settings", key);
  return record?.value as T | undefined;
}

export async function setSetting(key: string, value: unknown): Promise<void> {
  return withSaveState(async () => {
    await dbPut("settings", {
      key,
      value,
      updatedAt: now(),
    });
  });
}

export async function getAllSettings(): Promise<Record<string, unknown>> {
  const records = await dbGetAll<SettingValue>("settings");
  const result: Record<string, unknown> = {};
  for (const record of records) {
    result[record.key] = record.value;
  }
  return result;
}

// ============================================================================
// Metadata API
// ============================================================================

export async function getMetadata<T = unknown>(key: string): Promise<T | undefined> {
  const record = await dbGet<{ key: string; value: T }>("metadata", key);
  return record?.value;
}

export async function setMetadata(key: string, value: unknown): Promise<void> {
  await dbPut("metadata", { key, value });
}

// ============================================================================
// Export/Import Types
// ============================================================================

export interface ExportPayload {
  version: number;
  exportedAt: string;
  exportSource: "books-reader";
  data: {
    notes: Note[];
    highlights: Highlight[];
    bookmarks: Bookmark[];
    readPages: ReadPage[];
    readingPositions: ReadingPosition[];
    settings: Record<string, unknown>;
  };
  recordCounts: {
    notes: number;
    highlights: number;
    bookmarks: number;
    readPages: number;
    readingPositions: number;
  };
}

export interface ImportResult {
  inserted: number;
  updated: number;
  skipped: number;
  errors: string[];
}

// ============================================================================
// Export
// ============================================================================

export async function exportData(): Promise<ExportPayload> {
  const [notes, highlights, bookmarks, readPages, readingPositions, settings] = await Promise.all([
    dbGetAll<Note>("notes"),
    dbGetAll<Highlight>("highlights"),
    dbGetAll<Bookmark>("bookmarks"),
    dbGetAll<ReadPage>("readPages"),
    dbGetAll<ReadingPosition>("readingPosition"),
    getAllSettings(),
  ]);

  const payload: ExportPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    exportSource: "books-reader",
    data: { notes, highlights, bookmarks, readPages, readingPositions, settings },
    recordCounts: {
      notes: notes.length,
      highlights: highlights.length,
      bookmarks: bookmarks.length,
      readPages: readPages.length,
      readingPositions: readingPositions.length,
    },
  };

  return payload;
}

export async function downloadExport(): Promise<void> {
  const payload = await exportData();
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `books-reader-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ============================================================================
// Import
// ============================================================================

export async function importData(
  payload: ExportPayload,
  options: { merge?: boolean } = { merge: true }
): Promise<{ inserted: number; updated: number; skipped: number; errors: string[] }> {
  const result = { inserted: 0, updated: 0, skipped: 0, errors: [] as string[] };

  if (payload.version > 1) {
    result.errors.push(`Unsupported export version: ${payload.version}`);
    return result;
  }

  const { data } = payload;

  // Import notes
  for (const note of data.notes) {
    try {
      const existing = await getNote(note.id);
      if (existing) {
        await updateNote(note.id, note);
        result.updated++;
      } else {
        await createNote(note);
        result.inserted++;
      }
    } catch (e) {
      result.errors.push(`Note ${note.id}: ${e}`);
      result.skipped++;
    }
  }

  // Import highlights
  for (const highlight of data.highlights) {
    try {
      const existing = await getHighlight(highlight.id);
      if (existing) {
        await updateHighlight(highlight.id, highlight);
        result.updated++;
      } else {
        await createHighlight(highlight);
        result.inserted++;
      }
    } catch (e) {
      result.errors.push(`Highlight ${highlight.id}: ${e}`);
      result.skipped++;
    }
  }

  // Import bookmarks
  for (const bookmark of data.bookmarks) {
    try {
      const existing = await getBookmarkByPage(bookmark.bookId, bookmark.sectionId, bookmark.pageId);
      if (existing) {
        await dbPut("bookmarks", { ...bookmark, id: existing.id, updatedAt: now() });
        result.updated++;
      } else {
        await createBookmark(bookmark);
        result.inserted++;
      }
    } catch (e) {
      result.errors.push(`Bookmark ${bookmark.id}: ${e}`);
      result.skipped++;
    }
  }

  // Import read pages
  for (const readPage of data.readPages) {
    try {
      await markPageRead(readPage.bookId, readPage.sectionId, readPage.pageId);
      result.inserted++;
    } catch (e) {
      result.errors.push(`ReadPage: ${e}`);
      result.skipped++;
    }
  }

  // Import reading positions
  for (const pos of data.readingPositions) {
    try {
      await saveReadingPosition(pos);
      result.inserted++;
    } catch (e) {
      result.errors.push(`ReadingPosition: ${e}`);
      result.skipped++;
    }
  }

  // Import settings (merge)
  if (data.settings) {
    for (const [key, value] of Object.entries(data.settings)) {
      await setSetting(key, value);
    }
  }

  return { inserted: result.inserted, updated: result.updated, skipped: result.skipped, errors: result.errors };
}

export async function validateImportPayload(payload: unknown): Promise<{ valid: boolean; errors: string[] }> {
  const errors: string[] = [];

  if (!payload || typeof payload !== "object") {
    errors.push("Payload must be an object");
    return { valid: false, errors };
  }

  const obj = payload as Record<string, unknown>;

  if (obj.version !== 1) {
    errors.push(`Unsupported version: ${String(obj.version)}`);
  }

  if (obj.exportSource !== "books-reader") {
    errors.push(`Invalid source: ${String(obj.exportSource)}`);
  }

  if (!obj.data || typeof obj.data !== "object") {
    errors.push("Missing or invalid data object");
  }

  return { valid: errors.length === 0, errors };
}