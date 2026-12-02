/**
 * JSON Export Functionality
 * Exports all reading data as versioned JSON
 */

import type { Note, Highlight, Bookmark, ReadPage, ReadingPosition } from "./api";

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

export async function exportData(): Promise<ExportPayload> {
  const [notes, highlights, bookmarks, readPages, readingPositions, settings] = await Promise.all([
    getAllNotes(),
    getAllHighlights(),
    getAllBookmarks(),
    getAllReadPages(),
    getAllReadingPositions(),
    getAllSettings(),
  ]);

  const payload: ExportPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    exportSource: "books-reader",
    data: {
      notes,
      highlights,
      bookmarks,
      readPages,
      readingPositions,
      settings,
    },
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

async function getAllNotes(): Promise<Note[]> {
  // Import dynamically to avoid circular dependency
  const { dbGetAll } = await import("./api");
  return dbGetAll<Note>("notes");
}

async function getAllHighlights(): Promise<Highlight[]> {
  const { dbGetAll } = await import("./api");
  return dbGetAll<Highlight>("highlights");
}

async function getAllBookmarks(): Promise<Bookmark[]> {
  const { dbGetAll } = await import("./api");
  return dbGetAll<Bookmark>("bookmarks");
}

async function getAllReadPages(): Promise<ReadPage[]> {
  const { dbGetAll } = await import("./api");
  return dbGetAll<ReadPage>("readPages");
}

async function getAllReadingPositions(): Promise<ReadingPosition[]> {
  const { dbGetAll } = await import("./api");
  return dbGetAll<ReadingPosition>("readingPosition");
}

async function getAllSettings(): Promise<Record<string, unknown>> {
  const { getAllSettings } = await import("./api");
  return getAllSettings();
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