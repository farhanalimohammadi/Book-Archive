import { describe, it, expect, beforeAll, beforeEach, vi } from "vitest";
import "fake-indexeddb/auto";

vi.stubGlobal("window", globalThis);
import { getDB, resetDB } from "./idb";
import { DB_NAME, DB_VERSION, createOnUpgradeHandler } from "./schema";
import {
  saveReadingPosition,
  getReadingPosition,
  getAllReadingPositions,
  deleteReadingPosition,
  markPageRead,
  getReadPages,
  createBookmark,
  getBookmarks,
  deleteBookmark,
  createHighlight,
  getHighlights,
  updateHighlight,
  deleteHighlight,
} from "./api";

describe("Storage API (Reading Position, Read Pages, Bookmarks)", () => {
  beforeAll(async () => {
    const db = getDB({
      name: DB_NAME,
      version: DB_VERSION,
      onUpgrade: createOnUpgradeHandler(),
    });
    await db.open();
  });

  beforeEach(async () => {
    await deleteReadingPosition("book-a");
    await deleteReadingPosition("book-b");
  });

  it("saves, lists by updatedAt desc, and deletes reading positions", async () => {
    await saveReadingPosition({
      bookId: "book-a",
      sectionId: "sec-1",
      pageId: "p001",
      scrollY: 120,
      percent: 25,
    });

    await new Promise((r) => setTimeout(r, 10));

    await saveReadingPosition({
      bookId: "book-b",
      sectionId: "sec-2",
      pageId: "p010",
      scrollY: 450,
      percent: 80,
    });

    const all = await getAllReadingPositions();
    expect(all.length).toBeGreaterThanOrEqual(2);
    expect(all[0].bookId).toBe("book-b");

    const bookA = await getAllReadingPositions("book-a");
    expect(bookA).toHaveLength(1);
    expect(bookA[0].percent).toBe(25);

    await deleteReadingPosition("book-a", "sec-1");
    expect(await getReadingPosition("book-a", "sec-1")).toBeNull();
  });

  it("marks pages as read and retrieves them by book and section", async () => {
    await markPageRead("book-read-test", "sec-1", "p001");
    await markPageRead("book-read-test", "sec-1", "p002");
    await markPageRead("book-read-test", "sec-2", "p003");

    const pagesSec1 = await getReadPages("book-read-test", "sec-1");
    expect(pagesSec1).toHaveLength(2);
    expect(pagesSec1).toContain("p001");
    expect(pagesSec1).toContain("p002");
  });

  it("creates, queries by bookId, and deletes bookmarks", async () => {
    const bm = await createBookmark({
      bookId: "book-bm-test",
      sectionId: "sec-1",
      pageId: "p005",
    });

    const list = await getBookmarks({ bookId: "book-bm-test" });
    expect(list.some((item) => item.id === bm.id)).toBe(true);

    await deleteBookmark(bm.id);
    const afterDelete = await getBookmarks({ bookId: "book-bm-test" });
    expect(afterDelete.some((item) => item.id === bm.id)).toBe(false);
  });

  it("auto-initializes IndexedDB on first API call even after resetDB()", async () => {
    resetDB();
    const h = await createHighlight({
      bookId: "auto-init-book",
      sectionId: "sec-1",
      pageId: "p001",
      pageIdRef: "p001",
      quote: "متن خودکار",
      startOffset: 0,
      endOffset: 10,
      beforeContext: "",
      afterContext: "",
      color: "#FEF08A",
    });
    expect(h.id).toBeTruthy();
    await deleteHighlight(h.id);
  });

  it("creates, updates color, queries, and deletes highlights", async () => {
    const h = await createHighlight({
      bookId: "book-hl-test",
      sectionId: "sec-1",
      pageId: "p001",
      pageIdRef: "p001",
      quote: "نمونه متن",
      startOffset: 10,
      endOffset: 19,
      beforeContext: "قبل ",
      afterContext: " بعد",
      color: "#FEF08A",
    });

    const list = await getHighlights({ bookId: "book-hl-test", sectionId: "sec-1" });
    expect(list.some((item) => item.id === h.id && item.color === "#FEF08A")).toBe(true);

    const updated = await updateHighlight(h.id, { color: "#BBF7D0" });
    expect(updated.color).toBe("#BBF7D0");

    await deleteHighlight(h.id);
    const afterDelete = await getHighlights({ bookId: "book-hl-test" });
    expect(afterDelete.some((item) => item.id === h.id)).toBe(false);
  });
});
