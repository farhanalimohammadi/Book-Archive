/**
 * JSON Import Functionality
 * Imports reading data with validation, preview, and merge
 */

import { z } from "zod";
import {
  createNote,
  updateNote,
  getNote,
  createHighlight,
  updateHighlight,
  getHighlight,
  createBookmark,
  getBookmarkByPage,
  markPageRead,
  saveReadingPosition,
  setSetting,
} from "./api";

import type { Note, Highlight, Bookmark, ReadPage, ReadingPosition } from "./api";

export interface ImportPayload {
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

// Zod schemas for validation
const NoteSchema = z.object({
  id: z.string(),
  bookId: z.string(),
  sectionId: z.string(),
  pageId: z.string(),
  content: z.string(),
  position: z.object({ start: z.number(), end: z.number() }).optional(),
  createdAt: z.number(),
  updatedAt: z.number(),
});

const HighlightSchema = z.object({
  id: z.string(),
  bookId: z.string(),
  sectionId: z.string(),
  pageId: z.string(),
  quote: z.string(),
  startOffset: z.number(),
  endOffset: z.number(),
  beforeContext: z.string(),
  afterContext: z.string(),
  color: z.string(),
  pageIdRef: z.string(),
  createdAt: z.number(),
  updatedAt: z.number(),
});

const BookmarkSchema = z.object({
  id: z.string(),
  bookId: z.string(),
  sectionId: z.string(),
  pageId: z.string(),
  label: z.string().optional(),
  createdAt: z.number(),
  updatedAt: z.number(),
});

const ReadPageSchema = z.object({
  bookId: z.string(),
  sectionId: z.string(),
  pageId: z.string(),
  readAt: z.number(),
  createdAt: z.number(),
  updatedAt: z.number(),
});

const ReadingPositionSchema = z.object({
  bookId: z.string(),
  sectionId: z.string(),
  pageId: z.string(),
  scrollY: z.number(),
  percent: z.number(),
  createdAt: z.number(),
  updatedAt: z.number(),
});

const ImportPayloadSchema = z.object({
  version: z.number().int().positive(),
  exportedAt: z.string().datetime(),
  exportSource: z.literal("books-reader"),
  data: z.object({
    notes: z.array(z.any()).default([]),
    highlights: z.array(z.any()).default([]),
    bookmarks: z.array(z.any()).default([]),
    readPages: z.array(z.any()).default([]),
    readingPositions: z.array(z.any()).default([]),
    settings: z.record(z.string(), z.any()).optional(),
  }),
  recordCounts: z.object({
    notes: z.number().int().nonnegative(),
    highlights: z.number().int().nonnegative(),
    bookmarks: z.number().int().nonnegative(),
    readPages: z.number().int().nonnegative(),
    readingPositions: z.number().int().nonnegative(),
  }),
});

export async function validateImportPayload(payload: unknown): Promise<{ valid: boolean; errors: string[] }> {
  const errors: string[] = [];

  if (!payload || typeof payload !== "object") {
    errors.push("Payload must be an object");
    return { valid: false, errors };
  }

  const result = ImportPayloadSchema.safeParse(payload);
  if (!result.success) {
    for (const issue of result.error.issues) {
      errors.push(`${issue.path.join(".")}: ${issue.message}`);
    }
    return { valid: false, errors };
  }

  const typed = result.data;

  if (typed.version > 1) {
    errors.push(`Unsupported export version: ${typed.version}. Current version: 1`);
  }

  if (typed.exportSource !== "books-reader") {
    errors.push(`Invalid source: ${typed.exportSource}`);
  }

  // Validate individual records
  for (const note of typed.data.notes || []) {
    const itemResult = NoteSchema.safeParse(note);
    if (!itemResult.success) {
      errors.push(`Invalid note ${String((note as { id?: unknown })?.id)}: ${itemResult.error.issues.map(i => i.message).join(", ")}`);
    }
  }

  for (const highlight of typed.data.highlights || []) {
    const itemResult = HighlightSchema.safeParse(highlight);
    if (!itemResult.success) {
      errors.push(`Invalid highlight ${String((highlight as { id?: unknown })?.id)}: ${itemResult.error.issues.map(i => i.message).join(", ")}`);
    }
  }

  for (const bookmark of typed.data.bookmarks || []) {
    const itemResult = BookmarkSchema.safeParse(bookmark);
    if (!itemResult.success) {
      errors.push(`Invalid bookmark ${String((bookmark as { id?: unknown })?.id)}: ${itemResult.error.issues.map(i => i.message).join(", ")}`);
    }
  }

  for (const readPage of typed.data.readPages || []) {
    const itemResult = ReadPageSchema.safeParse(readPage);
    if (!itemResult.success) {
      errors.push(`Invalid readPage: ${itemResult.error.issues.map(i => i.message).join(", ")}`);
    }
  }

  return { valid: errors.length === 0, errors };
}

export interface ImportPreview {
  recordCounts: {
    notes: number;
    highlights: number;
    bookmarks: number;
    readPages: number;
    readingPositions: number;
  };
  conflicts: {
    notes: number;
    highlights: number;
    bookmarks: number;
  };
}

export async function previewImport(payload: unknown): Promise<ImportPreview> {
  const validation = await validateImportPayload(payload);
  if (!validation.valid) {
    throw new Error(validation.errors.join(", "));
  }

  const { data } = payload as ImportPayload;
  const { getNote, getHighlight, getBookmarkByPage } = await import("./api");

  // Check for conflicts (existing records with same ID)
  let notesConflicts = 0;
  let highlightsConflicts = 0;
  let bookmarksConflicts = 0;

  for (const note of data.notes || []) {
    const existing = await getNote(note.id);
    if (existing) notesConflicts++;
  }

  for (const highlight of data.highlights || []) {
    const existing = await getHighlight(highlight.id);
    if (existing) highlightsConflicts++;
  }

  for (const bookmark of data.bookmarks || []) {
    const existing = await getBookmarkByPage(bookmark.bookId, bookmark.sectionId, bookmark.pageId);
    if (existing) bookmarksConflicts++;
  }

  return {
    recordCounts: {
      notes: data.notes?.length || 0,
      highlights: data.highlights?.length || 0,
      bookmarks: data.bookmarks?.length || 0,
      readPages: data.readPages?.length || 0,
      readingPositions: data.readingPositions?.length || 0,
    },
    conflicts: {
      notes: notesConflicts,
      highlights: highlightsConflicts,
      bookmarks: bookmarksConflicts,
    },
  };
}

export interface ImportOptions {
  merge?: boolean; // Default: true
}

export interface ImportResult {
  inserted: number;
  updated: number;
  skipped: number;
  errors: string[];
}

export async function importData(
  payload: unknown,
  options: ImportOptions = { merge: true }
): Promise<ImportResult> {
  const validation = await validateImportPayload(payload);
  if (!validation.valid) {
    return { inserted: 0, updated: 0, skipped: 0, errors: validation.errors };
  }

  const typedPayload = payload as ImportPayload;
  const { merge = true } = options;
  const result: ImportResult = { inserted: 0, updated: 0, skipped: 0, errors: [] };
  const { data } = typedPayload;

  // Import notes
  for (const note of data.notes || []) {
    try {
      const existing = await getNote(note.id);
      if (existing) {
        if (merge) {
          await updateNote(note.id, note);
          result.updated++;
        } else {
          result.skipped++;
        }
      } else {
        await createNote(note);
        result.inserted++;
      }
    } catch (e) {
      result.errors.push(`Note ${note.id}: ${e instanceof Error ? e.message : String(e)}`);
      result.skipped++;
    }
  }

  // Import highlights
  for (const highlight of data.highlights || []) {
    try {
      const existing = await getHighlight(highlight.id);
      if (existing) {
        if (merge) {
          await updateHighlight(highlight.id, highlight);
          result.updated++;
        } else {
          result.skipped++;
        }
      } else {
        await createHighlight(highlight);
        result.inserted++;
      }
    } catch (e) {
      result.errors.push(`Highlight ${highlight.id}: ${e instanceof Error ? e.message : String(e)}`);
      result.skipped++;
    }
  }

  // Import bookmarks
  for (const bookmark of data.bookmarks || []) {
    try {
      const existing = await getBookmarkByPage(bookmark.bookId, bookmark.sectionId, bookmark.pageId);
      if (existing) {
        if (merge) {
          // Update existing bookmark
          const { updateBookmark } = await import("./api");
          await updateBookmark(existing.id, bookmark);
          result.updated++;
        } else {
          result.skipped++;
        }
      } else {
        await createBookmark(bookmark);
        result.inserted++;
      }
    } catch (e) {
      result.errors.push(`Bookmark ${bookmark.id}: ${e instanceof Error ? e.message : String(e)}`);
      result.skipped++;
    }
  }

  // Import read pages
  for (const readPage of data.readPages || []) {
    try {
      await markPageRead(readPage.bookId, readPage.sectionId, readPage.pageId);
      result.inserted++;
    } catch (e) {
      result.errors.push(`ReadPage: ${e instanceof Error ? e.message : String(e)}`);
      result.skipped++;
    }
  }

  // Import reading positions
  for (const pos of data.readingPositions || []) {
    try {
      await saveReadingPosition(pos);
      result.inserted++;
    } catch (e) {
      result.errors.push(`ReadingPosition: ${e instanceof Error ? e.message : String(e)}`);
      result.skipped++;
    }
  }

  // Import settings (merge)
  if (typedPayload.data.settings) {
    const { setSetting } = await import("./api");
    for (const [key, value] of Object.entries(typedPayload.data.settings)) {
      try {
        await setSetting(key, value);
      } catch (e) {
        result.errors.push(`Setting ${key}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
  }

  return { inserted: result.inserted, updated: result.updated, skipped: result.skipped, errors: result.errors };
}

export async function readImportFile(file: File): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result;
        if (typeof content === "string") {
          const parsed = JSON.parse(content);
          resolve(parsed);
        } else {
          reject(new Error("File must be text"));
        }
      } catch (e) {
        reject(new Error(`Invalid JSON: ${e instanceof Error ? e.message : String(e)}`));
      }
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsText(file);
  });
}