import { describe, it, expect, beforeAll, vi } from "vitest";
import "fake-indexeddb/auto";

vi.stubGlobal("window", globalThis);

import { getDB } from "./idb";
import { DB_NAME, DB_VERSION, createOnUpgradeHandler } from "./schema";
import {
  createNote,
  createBookmark,
  createHighlight,
  setSetting,
  getSetting,
  getNotes,
  getBookmarks,
  getHighlights,
  deleteNote,
  deleteBookmark,
  deleteHighlight,
} from "./api";
import { exportData } from "./export";
import { validateImportPayload, previewImport, importData } from "./import";

describe("Backup & Restore (Export / Import)", () => {
  beforeAll(async () => {
    const db = getDB({
      name: DB_NAME,
      version: DB_VERSION,
      onUpgrade: createOnUpgradeHandler(),
    });
    await db.open();
  });

  it("exports, validates, previews, and re-imports user study data cleanly", async () => {
    const note = await createNote({
      bookId: "backup-book",
      sectionId: "sec-1",
      pageId: "p001",
      content: "یادداشت پشتیبان",
    });

    const bookmark = await createBookmark({
      bookId: "backup-book",
      sectionId: "sec-1",
      pageId: "p001",
    });

    const highlight = await createHighlight({
      bookId: "backup-book",
      sectionId: "sec-1",
      pageId: "p001",
      pageIdRef: "p001",
      quote: "متن مهم",
      startOffset: 0,
      endOffset: 7,
      beforeContext: "",
      afterContext: "",
      color: "#FEF08A",
    });

    await setSetting("fontSize", 18);

    const payload = await exportData();
    expect(payload.version).toBe(1);
    expect(payload.exportSource).toBe("books-reader");
    expect(payload.recordCounts.notes).toBeGreaterThanOrEqual(1);

    const validation = await validateImportPayload(payload);
    expect(validation.valid).toBe(true);

    // Delete records locally, then restore from exported payload
    await deleteNote(note.id);
    await deleteBookmark(bookmark.id);
    await deleteHighlight(highlight.id);
    await setSetting("fontSize", 16);

    const preview = await previewImport(payload);
    expect(preview.recordCounts.notes).toBeGreaterThanOrEqual(1);

    const result = await importData(payload, { merge: true });
    expect(result.errors).toEqual([]);
    expect(result.inserted).toBeGreaterThanOrEqual(3);

    const restoredNotes = await getNotes({ bookId: "backup-book" });
    const restoredBookmarks = await getBookmarks({ bookId: "backup-book" });
    const restoredHighlights = await getHighlights({ bookId: "backup-book" });

    expect(restoredNotes.some((n) => n.id === note.id)).toBe(true);
    expect(restoredBookmarks.some((b) => b.id === bookmark.id)).toBe(true);
    expect(restoredHighlights.some((h) => h.id === highlight.id)).toBe(true);
    expect(await getSetting<number>("fontSize")).toBe(18);
  });
});
