"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Drawer } from "@/components/ui/Drawer";
import { IconButton } from "@/components/ui/IconButton";
import { Button } from "@/components/ui/Button";
import { useStudyDrawer } from "@/lib/studyDrawerContext";
import { usePageContext } from "./PageObserver";
import {
  downloadExport,
  readImportFile,
  previewImport,
  importData,
  ImportPreview,
  createNote,
  updateNote,
  deleteNote,
  getNotes,
  getNotesByPage,
  getBookmarks,
  createBookmark,
  deleteBookmark,
  getHighlights,
  deleteHighlight,
} from "@/lib/storage";
import { Note, Bookmark, Highlight } from "@/lib/storage/api";
import { sectionAnchorUrl, sectionUrl } from "@/lib/books";
import {
  BOOKMARKS_CHANGED_EVENT,
  HIGHLIGHTS_CHANGED_EVENT,
  notifyBookmarksChanged,
  notifyHighlightsChanged,
} from "@/lib/hooks/useReadingProgress";
import { NoteModal } from "@/components/ui/NoteModal";

type StudyTab = "toc" | "notes" | "bookmarks" | "highlights" | "settings";

const tabs: { id: StudyTab; label: string; icon: React.ReactNode }[] = [
  {
    id: "toc",
    label: "فهرست",
    icon: (
      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h10M4 18h10" />
      </svg>
    ),
  },
  {
    id: "notes",
    label: "یادداشت‌ها",
    icon: (
      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
      </svg>
    ),
  },
  {
    id: "bookmarks",
    label: "کتاب‌نماها",
    icon: (
      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
      </svg>
    ),
  },
  {
    id: "highlights",
    label: "هایلایت‌ها",
    icon: (
      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253v-13Z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0Z" />
      </svg>
    ),
  },
  {
    id: "settings",
    label: "تنظیمات",
    icon: (
      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-1.066 2.573c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  },
];

interface StudyDrawerProps {
  position?: "right" | "bottom";
  section: {
    slug: string;
    bookSlug: string;
  };
  bookSections?: { slug: string; title: string }[];
}

export function StudyDrawer({ position = "right", section, bookSections = [] }: StudyDrawerProps) {
  const router = useRouter();
  const { isOpen, close } = useStudyDrawer();
  const { activePageId, activePageIndex, totalPages, pages, setActivePage } = usePageContext();
  const [activeTab, setActiveTab] = useState<StudyTab>("notes");
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [importPreview, setImportPreview] = useState<ImportPreview | null>(null);
  const [importPayload, setImportPayload] = useState<unknown>(null);
  const [importResult, setImportResult] = useState<{ inserted: number; updated: number; skipped: number; errors: string[] } | null>(null);
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Notes state
  const [notes, setNotes] = useState<Note[]>([]);
  const [notesScope, setNotesScope] = useState<"page" | "book">("page");
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);

  // Bookmarks state
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);

  // Highlights state
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [highlightsScope, setHighlightsScope] = useState<"page" | "book">("page");

  // Settings state
  const [fontSize, setFontSize] = useState(16);
  const [lineHeight, setLineHeight] = useState(1.7);
  const [measureWidth, setMeasureWidth] = useState(65);

  const saveSetting = async (key: string, value: number | string | boolean) => {
    try {
      const { setSetting } = await import("@/lib/storage");
      await setSetting(key, value);
    } catch (e) {
      console.warn("Failed to save setting:", e);
    }
  };

  const loadNotes = useCallback(async () => {
    if (!section) return;
    if (notesScope === "page" && !activePageId) return;
    try {
      const items =
        notesScope === "book"
          ? await getNotes({ bookId: section.bookSlug })
          : await getNotesByPage(section.bookSlug, section.slug, activePageId!);
      setNotes(items);
    } catch (e) {
      console.warn("Failed to load notes:", e);
    }
  }, [activePageId, section, notesScope]);

  // Load settings on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { getSetting } = await import("@/lib/storage");
        const [fs, lh, mw] = await Promise.all([
          getSetting("fontSize"),
          getSetting("lineHeight"),
          getSetting("measureWidth"),
        ]);
        if (cancelled) return;
        if (typeof fs === "number") setFontSize(fs);
        if (typeof lh === "number") setLineHeight(lh);
        if (typeof mw === "number") setMeasureWidth(mw);
      } catch (e) {
        console.warn("Failed to load settings:", e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Load notes for current page or whole book
  useEffect(() => {
    if (!section) return;
    if (notesScope === "page" && !activePageId) return;
    let cancelled = false;
    (async () => {
      try {
        const items =
          notesScope === "book"
            ? await getNotes({ bookId: section.bookSlug })
            : await getNotesByPage(section.bookSlug, section.slug, activePageId!);
        if (!cancelled) {
          setNotes(items);
        }
      } catch (e) {
        console.warn("Failed to load notes:", e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activePageId, section, notesScope]);

  // Load highlights and sync on changes
  useEffect(() => {
    if (!section.bookSlug) return;
    if (highlightsScope === "page" && !activePageId) return;
    let cancelled = false;

    const loadHighlights = async () => {
      try {
        const items =
          highlightsScope === "book"
            ? await getHighlights({ bookId: section.bookSlug })
            : await getHighlights({
                bookId: section.bookSlug,
                sectionId: section.slug,
                pageId: activePageId!,
              });
        if (!cancelled) {
          setHighlights(items);
        }
      } catch (e) {
        console.warn("Failed to load highlights:", e);
      }
    };

    loadHighlights();
    window.addEventListener(HIGHLIGHTS_CHANGED_EVENT, loadHighlights);
    return () => {
      cancelled = true;
      window.removeEventListener(HIGHLIGHTS_CHANGED_EVENT, loadHighlights);
    };
  }, [activePageId, section, highlightsScope]);

  // Load bookmarks for book and sync on changes
  useEffect(() => {
    if (!section.bookSlug) return;
    let cancelled = false;

    const loadBookmarks = async () => {
      try {
        const items = await getBookmarks({ bookId: section.bookSlug });
        if (!cancelled) {
          setBookmarks(items);
        }
      } catch (e) {
        console.warn("Failed to load bookmarks:", e);
      }
    };

    loadBookmarks();
    window.addEventListener(BOOKMARKS_CHANGED_EVENT, loadBookmarks);
    return () => {
      cancelled = true;
      window.removeEventListener(BOOKMARKS_CHANGED_EVENT, loadBookmarks);
    };
  }, [section.bookSlug]);

  const currentPageBookmark = activePageId
    ? bookmarks.find((b) => b.sectionId === section.slug && b.pageId === activePageId)
    : undefined;

  const handleToggleCurrentBookmark = async () => {
    if (!activePageId) return;
    try {
      if (currentPageBookmark) {
        await deleteBookmark(currentPageBookmark.id);
      } else {
        await createBookmark({
          bookId: section.bookSlug,
          sectionId: section.slug,
          pageId: activePageId,
        });
      }
      notifyBookmarksChanged();
    } catch (e) {
      console.error("Failed to toggle bookmark:", e);
    }
  };

  const handleDeleteBookmark = async (id: string) => {
    try {
      await deleteBookmark(id);
      notifyBookmarksChanged();
    } catch (e) {
      console.error("Failed to delete bookmark:", e);
    }
  };

  const jumpToLocation = (targetSectionId: string, targetPageId: string, highlightId?: string) => {
    if (targetSectionId === section.slug) {
      const targetEl =
        (highlightId && document.querySelector(`mark[data-highlight-id="${highlightId}"]`)) ||
        document.querySelector(`[data-page-id="${targetPageId}"]`);
      targetEl?.scrollIntoView({ behavior: "smooth", block: "center" });

      const idx = pages.findIndex((p) => p.id === targetPageId);
      if (idx >= 0) {
        setActivePage(targetPageId, idx);
      }
      if (typeof window !== "undefined" && window.innerWidth < 768) {
        close();
      }
      return;
    }

    router.push(sectionAnchorUrl(section.bookSlug, targetSectionId, targetPageId));
  };

  const handleJumpToBookmark = (bookmark: Bookmark) => {
    jumpToLocation(bookmark.sectionId, bookmark.pageId);
  };

  const handleDeleteHighlight = async (id: string) => {
    try {
      await deleteHighlight(id);
      notifyHighlightsChanged();
    } catch (e) {
      console.error("Failed to delete highlight:", e);
    }
  };

  const handleAddNote = () => {
    setEditingNote(null);
    setShowNoteModal(true);
  };

  const handleEditNote = (note: Note) => {
    setEditingNote(note);
    setShowNoteModal(true);
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!confirm("آیا از حذف این یادداشت مطمئن هستید؟")) return;
    try {
      await deleteNote(noteId);
      await loadNotes();
    } catch (e) {
      console.error("Failed to delete note:", e);
      alert("حذف یادداشت ناموفق بود");
    }
  };

  const handleSaveNote = async (content: string) => {
    if (!activePageId || !section) return;
    try {
      if (editingNote) {
        await updateNote(editingNote.id, { content });
      } else {
        await createNote({
          bookId: section.bookSlug,
          sectionId: section.slug,
          pageId: activePageId,
          content,
        });
      }
      setShowNoteModal(false);
      setEditingNote(null);
      await loadNotes();
    } catch (e) {
      console.error("Failed to save note:", e);
      alert("ذخیره نشد. لطفاً دوباره تلاش کنید.");
    }
  };

  const handleFontSizeChange = (value: number) => {
    setFontSize(value);
    saveSetting("fontSize", value);
    document.documentElement.style.setProperty("--font-size-base", `${value}px`);
  };

  const handleLineHeightChange = (value: number) => {
    setLineHeight(value);
    saveSetting("lineHeight", value);
    document.documentElement.style.setProperty("--line-height-base", value.toString());
  };

  const handleMeasureWidthChange = (value: number) => {
    setMeasureWidth(value);
    saveSetting("measureWidth", value);
    document.documentElement.style.setProperty("--measure-width", `${value}ch`);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const { downloadExport } = await import("@/lib/storage");
      await downloadExport();
    } catch (e) {
      console.error("Export failed:", e);
      alert(`خروجی گرفتن ناموفق بود: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setExporting(false);
    }
  };

  const handleImportFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const { readImportFile, previewImport } = await import("@/lib/storage");
      const payload = await readImportFile(file);
      const preview = await previewImport(payload);
      setImportPreview(preview);
      setImportPayload(payload);
      setShowImportDialog(true);
    } catch (e) {
      alert(`فایل نامعتبر است: ${e instanceof Error ? e.message : String(e)}`);
    }
    e.target.value = "";
  };

  const handleImportConfirm = async () => {
    if (!importPreview || !importPayload) return;
    setImporting(true);
    try {
      const { importData } = await import("@/lib/storage");
      const result = await importData(importPayload, { merge: true });
      if (result.errors.length > 0) {
        alert(`وارد کردن با خطا مواجه شد: ${result.errors.slice(0, 3).join(", ")}${result.errors.length > 3 ? " و موارد دیگر" : ""}`);
      } else {
        alert(`وارد کردن موفق بود: ${result.inserted} افزوده، ${result.updated} به‌روزرسانی، ${result.skipped} رد شده`);
      }
      setImportResult({ inserted: result.inserted, updated: result.updated, skipped: result.skipped, errors: result.errors });
    } catch (e) {
      console.error("Import failed:", e);
      alert(`وارد کردن ناموفق بود: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setImporting(false);
      setShowImportDialog(false);
      setImportPreview(null);
      setImportPayload(null);
    }
  };

  if (!isOpen) return null;

  const renderTabContent = () => {
    switch (activeTab) {
      case "toc":
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-primary mb-3">صفحات این بخش</h3>
              {pages.length === 0 ? (
                <p className="text-sm text-tertiary">صفحه‌ای ثبت نشده است.</p>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {pages.map((page, idx) => {
                    const isCurrent = page.id === activePageId;
                    return (
                      <button
                        key={page.id}
                        type="button"
                        onClick={() => jumpToLocation(section.slug, page.id)}
                        className={`px-3 py-2 rounded-lg text-sm border transition-fast text-center ${
                          isCurrent
                            ? "bg-accent-light text-accent border-accent/50 font-semibold"
                            : "bg-surface-hover text-primary border-divider hover:border-accent/40"
                        }`}
                      >
                        صفحه {page.sourcePage || idx + 1}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {bookSections.length > 0 && (
              <div className="pt-4 border-t border-divider">
                <h4 className="text-base font-semibold text-primary mb-3">بخش‌های کتاب</h4>
                <ul className="space-y-1.5">
                  {bookSections.map((sec) => {
                    const isCurrentSec = sec.slug === section.slug;
                    return (
                      <li key={sec.slug}>
                        <button
                          type="button"
                          onClick={() => {
                            if (isCurrentSec) return;
                            if (typeof window !== "undefined" && window.innerWidth < 768) {
                              close();
                            }
                            router.push(sectionUrl(section.bookSlug, sec.slug));
                          }}
                          className={`w-full text-right px-3 py-2 rounded-lg text-sm transition-fast flex items-center justify-between ${
                            isCurrentSec
                              ? "bg-accent-light text-accent font-semibold"
                              : "text-primary hover:bg-surface-hover"
                          }`}
                        >
                          <span className="truncate">{sec.title}</span>
                          {isCurrentSec && (
                            <span className="text-xs text-accent">در حال مطالعه</span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        );
      case "notes":
        return (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-semibold text-primary">یادداشت‌ها</h3>
              <Button variant="secondary" size="sm" onClick={handleAddNote}>
                افزودن یادداشت
              </Button>
            </div>
            <div className="inline-flex rounded-lg bg-surface-hover p-1 border border-divider">
              <button
                type="button"
                onClick={() => setNotesScope("page")}
                className={`px-3 py-1 text-xs rounded-md transition-fast ${
                  notesScope === "page" ? "bg-surface text-primary font-medium shadow-xs" : "text-secondary hover:text-primary"
                }`}
              >
                صفحهٔ فعلی
              </button>
              <button
                type="button"
                onClick={() => setNotesScope("book")}
                className={`px-3 py-1 text-xs rounded-md transition-fast ${
                  notesScope === "book" ? "bg-surface text-primary font-medium shadow-xs" : "text-secondary hover:text-primary"
                }`}
              >
                کل کتاب
              </button>
            </div>
            {notes.length === 0 ? (
              <div className="text-center py-12 text-tertiary">
                <svg className="mx-auto h-12 w-12 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                <p className="text-secondary">
                  {notesScope === "book"
                    ? "هنوز یادداشتی برای این کتاب ثبت نشده است."
                    : "هنوز یادداشتی برای این صفحه ثبت نشده است."}
                </p>
                <p className="text-sm mt-1">برای افزودن یادداشت، دکمه «افزودن یادداشت» را بزنید.</p>
              </div>
            ) : (
              <ul className="space-y-3">
                {notes.map((note) => {
                  const sectionTitle =
                    bookSections.find((s) => s.slug === note.sectionId)?.title || note.sectionId;
                  const sourcePage =
                    note.sectionId === section.slug
                      ? pages.find((p) => p.id === note.pageId)?.sourcePage || note.pageId
                      : note.pageId;

                  return (
                    <li key={note.id} className="p-4 bg-surface-hover rounded-lg border border-divider space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-primary prose prose-sm flex-1">{note.content}</p>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <IconButton
                            label="ویرایش"
                            onClick={() => handleEditNote(note)}
                            className="text-secondary hover:text-primary"
                            size="sm"
                          >
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </IconButton>
                          <IconButton
                            label="حذف"
                            onClick={() => handleDeleteNote(note.id)}
                            className="text-secondary hover:text-error"
                            size="sm"
                          >
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </IconButton>
                        </div>
                      </div>
                      <div className="text-xs text-tertiary flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => jumpToLocation(note.sectionId, note.pageId)}
                          className="text-accent hover:underline focus:outline-none"
                        >
                          {sectionTitle} • صفحه {sourcePage}
                        </button>
                        <span>{new Date(note.updatedAt).toLocaleDateString("fa-IR")}</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      case "bookmarks":
        return (
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-primary">کتاب‌نماها</h3>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleToggleCurrentBookmark}
                disabled={!activePageId}
              >
                {currentPageBookmark ? "حذف کتاب‌نمای صفحه" : "افزودن کتاب‌نما"}
              </Button>
            </div>
            {bookmarks.length === 0 ? (
              <div className="text-center py-12 text-tertiary">
                <svg className="mx-auto h-12 w-12 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                </svg>
                <p className="text-secondary">هنوز کتاب‌نمایی برای این کتاب ثبت نشده است.</p>
                <p className="text-sm mt-1">برای نشانه‌گذاری صفحهٔ فعلی، دکمه «افزودن کتاب‌نما» را بزنید.</p>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {bookmarks.map((bookmark) => {
                  const sectionTitle =
                    bookSections.find((s) => s.slug === bookmark.sectionId)?.title || bookmark.sectionId;
                  const sourcePage =
                    bookmark.sectionId === section.slug
                      ? pages.find((p) => p.id === bookmark.pageId)?.sourcePage || bookmark.pageId
                      : bookmark.pageId;
                  const isCurrent =
                    bookmark.sectionId === section.slug && bookmark.pageId === activePageId;

                  return (
                    <li
                      key={bookmark.id}
                      className={`p-3 rounded-lg border transition-fast flex items-center justify-between gap-2 ${
                        isCurrent
                          ? "bg-accent-light/70 border-accent/40"
                          : "bg-surface-hover border-divider hover:border-accent/40"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleJumpToBookmark(bookmark)}
                        className="flex-1 text-right min-w-0 focus:outline-none"
                      >
                        <p className="font-medium text-primary truncate">{sectionTitle}</p>
                        <p className="text-xs text-secondary mt-0.5">
                          صفحه {sourcePage} • {new Date(bookmark.updatedAt).toLocaleDateString("fa-IR")}
                        </p>
                      </button>
                      <IconButton
                        label="حذف کتاب‌نما"
                        onClick={() => handleDeleteBookmark(bookmark.id)}
                        className="text-secondary hover:text-error flex-shrink-0"
                        size="sm"
                      >
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </IconButton>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      case "highlights":
        return (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-semibold text-primary">هایلایت‌ها</h3>
              <div className="inline-flex rounded-lg bg-surface-hover p-1 border border-divider">
                <button
                  type="button"
                  onClick={() => setHighlightsScope("page")}
                  className={`px-3 py-1 text-xs rounded-md transition-fast ${
                    highlightsScope === "page" ? "bg-surface text-primary font-medium shadow-xs" : "text-secondary hover:text-primary"
                  }`}
                >
                  صفحهٔ فعلی
                </button>
                <button
                  type="button"
                  onClick={() => setHighlightsScope("book")}
                  className={`px-3 py-1 text-xs rounded-md transition-fast ${
                    highlightsScope === "book" ? "bg-surface text-primary font-medium shadow-xs" : "text-secondary hover:text-primary"
                  }`}
                >
                  کل کتاب
                </button>
              </div>
            </div>
            {highlights.length === 0 ? (
              <div className="text-center py-12 text-tertiary">
                <svg className="mx-auto h-12 w-12 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253v-13Z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0Z" />
                </svg>
                <p className="text-secondary">
                  {highlightsScope === "book"
                    ? "هنوز هایلایتی برای این کتاب ثبت نشده است."
                    : "هنوز هایلایتی برای این صفحه ثبت نشده است."}
                </p>
                <p className="text-sm mt-1">بخشی از متن را انتخاب کنید و رنگ دلخواه را بزنید.</p>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {highlights.map((item) => {
                  const sectionTitle =
                    bookSections.find((s) => s.slug === item.sectionId)?.title || item.sectionId;
                  const sourcePage =
                    item.sectionId === section.slug
                      ? pages.find((p) => p.id === item.pageId)?.sourcePage || item.pageId
                      : item.pageId;

                  return (
                    <li
                      key={item.id}
                      className="p-3 rounded-lg bg-surface-hover border border-divider hover:border-accent/40 transition-fast flex items-start gap-2.5"
                    >
                      <span
                        className="w-1.5 self-stretch rounded-full flex-shrink-0"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <button
                        type="button"
                        onClick={() => jumpToLocation(item.sectionId, item.pageId, item.id)}
                        className="flex-1 text-right min-w-0 focus:outline-none"
                      >
                        <p className="text-sm text-primary line-clamp-3 leading-relaxed">
                          «{item.quote}»
                        </p>
                        <p className="text-xs text-tertiary mt-1.5">
                          {sectionTitle} • صفحه {sourcePage}
                        </p>
                      </button>
                      <IconButton
                        label="حذف هایلایت"
                        onClick={() => handleDeleteHighlight(item.id)}
                        className="text-secondary hover:text-error flex-shrink-0"
                        size="sm"
                      >
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </IconButton>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      case "settings":
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-primary">تنظیمات مطالعه</h3>

            <div>
              <h4 className="font-medium text-primary mb-3">اندازه فونت</h4>
              <div className="flex items-center gap-4">
                <Button variant="ghost" size="sm" className="w-10 h-10" onClick={() => handleFontSizeChange(Math.max(12, fontSize - 1))}>
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </Button>
                <div className="flex-1 h-2 bg-divider rounded-full overflow-hidden">
                  <div className="h-full bg-accent rounded-full" style={{ width: `${((fontSize - 12) / 12) * 100}%` }} />
                </div>
                <Button variant="ghost" size="sm" className="w-10 h-10" onClick={() => handleFontSizeChange(Math.min(24, fontSize + 1))}>
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                </Button>
                <span className="w-12 text-center text-sm font-mono">{fontSize}px</span>
              </div>
            </div>

            <div>
              <h4 className="font-medium text-primary mb-3">ارتفاع خط</h4>
              <div className="flex items-center gap-4">
                <Button variant="ghost" size="sm" className="w-10 h-10" onClick={() => handleLineHeightChange(Math.max(1.2, lineHeight - 0.1))}>
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </Button>
                <div className="flex-1 h-2 bg-divider rounded-full overflow-hidden">
                  <div className="h-full bg-accent rounded-full" style={{ width: `${((lineHeight - 1.2) / 1.3) * 100}%` }} />
                </div>
                <Button variant="ghost" size="sm" className="w-10 h-10" onClick={() => handleLineHeightChange(Math.min(2.5, lineHeight + 0.1))}>
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                </Button>
                <span className="w-12 text-center text-sm font-mono">{lineHeight.toFixed(1)}</span>
              </div>
            </div>

            <div>
              <h4 className="font-medium text-primary mb-3">عرض متن (Measure)</h4>
              <div className="flex items-center gap-4">
                <Button variant="ghost" size="sm" className="w-10 h-10" onClick={() => handleMeasureWidthChange(Math.max(40, measureWidth - 5))}>
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </Button>
                <div className="flex-1 h-2 bg-divider rounded-full overflow-hidden">
                  <div className="h-full bg-accent rounded-full" style={{ width: `${((measureWidth - 40) / 40) * 100}%` }} />
                </div>
                <Button variant="ghost" size="sm" className="w-10 h-10" onClick={() => handleMeasureWidthChange(Math.min(100, measureWidth + 5))}>
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                </Button>
                <span className="w-12 text-center text-sm font-mono">{measureWidth}ch</span>
              </div>
            </div>

            <div className="pt-4 border-t border-divider space-y-3">
              <h4 className="font-medium text-primary mb-3">پشتیبان‌گیری و بازیابی</h4>

              <div className="flex flex-col gap-2">
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={handleExport}
                  disabled={exporting}
                >
                  {exporting ? "در حال تهیه خروجی..." : "خروجی گرفتن داده‌ها (JSON)"}
                </Button>

                <label className="cursor-pointer">
                  <Button variant="secondary" className="w-full">
                    وارد کردن داده‌ها (JSON)
                  </Button>
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleImportFileSelect}
                    className="hidden"
                  />
                </label>
              </div>

              {importPreview && (
                <div className="p-3 bg-surface-hover rounded-lg border border-divider space-y-2">
                  <h5 className="font-medium text-primary">پیش‌نمایش وارد کردن:</h5>
                  <div className="text-sm text-secondary space-y-1">
                    <div>یادداشت‌ها: {importPreview.recordCounts.notes} ({importPreview.conflicts.notes} تداخل)</div>
                    <div>هایلایت‌ها: {importPreview.recordCounts.highlights} ({importPreview.conflicts.highlights} تداخل)</div>
                    <div>کتاب‌نماها: {importPreview.recordCounts.bookmarks} ({importPreview.conflicts.bookmarks} تداخل)</div>
                    <div>صفحات خوانده‌شده: {importPreview.recordCounts.readPages}</div>
                    <div>مواقع خواندن: {importPreview.recordCounts.readingPositions}</div>
                  </div>
                  <div className="flex gap-2 pt-2">
                    <Button variant="primary" size="sm" onClick={handleImportConfirm} disabled={importing}>
                      {importing ? "در حال وارد کردن..." : "تأیید و وارد کردن"}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setShowImportDialog(false)}>
                      انصراف
                    </Button>
                  </div>
                </div>
              )}

              {importResult && (
                <div className="p-3 rounded-lg border border-divider space-y-1">
                  <h5 className="font-medium text-primary">نتیجه وارد کردن:</h5>
                  <div className="text-sm text-secondary space-y-1">
                    <div>افزوده شده: {importResult.inserted}</div>
                    <div>به‌روزرسانی شده: {importResult.updated}</div>
                    <div>رد شده: {importResult.skipped}</div>
                    {importResult.errors.length > 0 && (
                      <div className="text-error mt-2 text-xs">
                        خطاها: {importResult.errors.slice(0, 3).join(", ")}
                        {importResult.errors.length > 3 && ` و ${importResult.errors.length - 3} مورد دیگر`}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        );
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <Drawer
      open={isOpen}
      onClose={close}
      position={position}
      title={position === "right" ? "پانل مطالعه" : undefined}
      mobileFullWidth={true}
    >
      <div className="flex flex-col h-full">
        {/* Tab Bar - only on desktop side panel */}
        {position === "right" && (
          <nav className="border-b border-divider overflow-x-auto" aria-label="برگه‌های پانل مطالعه">
            <ul className="flex justify-between" role="tablist">
              {tabs.map((tab) => (
                <li key={tab.id} role="presentation" className="flex-1 min-w-0">
                  <button
                    role="tab"
                    aria-selected={activeTab === tab.id}
                    aria-label={tab.label}
                    onClick={() => setActiveTab(tab.id)}
                    className={`
                      w-full flex flex-col items-center gap-1 px-1.5 py-2.5 text-xs font-medium transition-fast
                      border-b-2 -mb-px whitespace-nowrap
                      ${activeTab === tab.id
                        ? "border-accent text-accent bg-accent-light/40"
                        : "border-transparent text-tertiary hover:text-secondary"
                      }
                    `}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {/* Mobile Tab Bar - only on bottom sheet */}
        {position === "bottom" && (
          <nav className="border-t border-divider sticky bottom-0 bg-surface/95 backdrop-blur-sm z-sticky" aria-label="برگه‌های پانل مطالعه">
            <ul className="flex" role="tablist">
              {tabs.map((tab) => (
                <li key={tab.id} role="presentation" className="flex-1">
                  <button
                    role="tab"
                    aria-selected={activeTab === tab.id}
                    aria-label={tab.label}
                    onClick={() => setActiveTab(tab.id)}
                    className={`
                      w-full flex flex-col items-center gap-1 px-2 py-2 text-xs font-medium transition-fast
                      ${activeTab === tab.id
                        ? "text-accent"
                        : "text-tertiary hover:text-secondary"
                      }
                    `}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto" role="tabpanel" aria-labelledby={`tab-${activeTab}`}>
          {renderTabContent()}
        </div>
      </div>
    </Drawer>
      <NoteModal
        isOpen={showNoteModal}
        onClose={() => {
          setShowNoteModal(false);
          setEditingNote(null);
        }}
        onSave={handleSaveNote}
        initialContent={editingNote?.content || ""}
        title={editingNote ? "ویرایش یادداشت" : "یادداشت جدید"}
      />
    </>
  );
}