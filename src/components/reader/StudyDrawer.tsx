"use client";

import { useState, useEffect, useCallback, useRef, useSyncExternalStore } from "react";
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
  getSetting,
  setSetting,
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

const DEFAULT_SETTINGS = {
  fontSize: 16,
  lineHeight: 1.7,
  measureWidth: 65,
} as const;

const tabs: { id: StudyTab; label: string; icon: React.ReactNode }[] = [
  {
    id: "toc",
    label: "فهرست",
    icon: (
      <svg className="h-4.5 w-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h10M4 18h10" />
      </svg>
    ),
  },
  {
    id: "notes",
    label: "یادداشت‌ها",
    icon: (
      <svg className="h-4.5 w-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
      </svg>
    ),
  },
  {
    id: "bookmarks",
    label: "کتاب‌نماها",
    icon: (
      <svg className="h-4.5 w-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
      </svg>
    ),
  },
  {
    id: "highlights",
    label: "هایلایت‌ها",
    icon: (
      <svg className="h-4.5 w-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
      </svg>
    ),
  },
  {
    id: "settings",
    label: "تنظیمات",
    icon: (
      <svg className="h-4.5 w-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-1.066 2.573c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  },
];

function subscribeMobile(callback: () => void) {
  const mql = window.matchMedia("(max-width: 767px)");
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getMobileSnapshot() {
  return window.matchMedia("(max-width: 767px)").matches;
}

function getMobileServerSnapshot() {
  return false;
}

interface StudyDrawerProps {
  position?: "right" | "bottom";
  section: {
    slug: string;
    bookSlug: string;
  };
  bookSections?: { slug: string; title: string }[];
}

export function StudyDrawer({ position, section, bookSections = [] }: StudyDrawerProps) {
  const router = useRouter();
  const { isOpen, close } = useStudyDrawer();
  const { activePageId, pages, setActivePage } = usePageContext();
  const isMobile = useSyncExternalStore(subscribeMobile, getMobileSnapshot, getMobileServerSnapshot);
  const resolvedPosition: "right" | "bottom" = position ?? (isMobile ? "bottom" : "right");

  const [activeTab, setActiveTab] = useState<StudyTab>("toc");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Import/Export state
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [importPreview, setImportPreview] = useState<ImportPreview | null>(null);
  const [importPayload, setImportPayload] = useState<unknown>(null);
  const [importResult, setImportResult] = useState<{
    inserted: number;
    updated: number;
    skipped: number;
    errors: string[];
  } | null>(null);
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Notes state
  const [notes, setNotes] = useState<Note[]>([]);
  const [notesScope, setNotesScope] = useState<"page" | "book">("page");
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [confirmDeleteNoteId, setConfirmDeleteNoteId] = useState<string | null>(null);

  // Bookmarks state
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);

  // Highlights state
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [highlightsScope, setHighlightsScope] = useState<"page" | "book">("page");

  // Settings state
  const [fontSize, setFontSize] = useState<number>(DEFAULT_SETTINGS.fontSize);
  const [lineHeight, setLineHeight] = useState<number>(DEFAULT_SETTINGS.lineHeight);
  const [measureWidth, setMeasureWidth] = useState<number>(DEFAULT_SETTINGS.measureWidth);

  const showToast = useCallback((type: "success" | "error", text: string) => {
    setFeedback({ type, text });
  }, []);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 4000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const persistSetting = async (key: string, value: number | string | boolean) => {
    try {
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
        showToast("success", "کتاب‌نمای این صفحه حذف شد.");
      } else {
        await createBookmark({
          bookId: section.bookSlug,
          sectionId: section.slug,
          pageId: activePageId,
        });
        showToast("success", "کتاب‌نما برای این صفحه ثبت شد.");
      }
      notifyBookmarksChanged();
    } catch (e) {
      console.error("Failed to toggle bookmark:", e);
      showToast("error", "تغییر وضعیت کتاب‌نما ناموفق بود.");
    }
  };

  const handleDeleteBookmark = async (id: string) => {
    try {
      await deleteBookmark(id);
      notifyBookmarksChanged();
      showToast("success", "کتاب‌نما حذف شد.");
    } catch (e) {
      console.error("Failed to delete bookmark:", e);
      showToast("error", "حذف کتاب‌نما ناموفق بود.");
    }
  };

  const jumpToLocation = (targetSectionId: string, targetPageId: string, highlightId?: string) => {
    if (targetSectionId === section.slug) {
      const targetEl =
        (highlightId && document.querySelector(`mark[data-highlight-id="${highlightId}"]`)) ||
        document.querySelector(`[data-page-id="${targetPageId}"]`);
      targetEl?.scrollIntoView({ behavior: "smooth", block: "start" });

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
      showToast("success", "هایلایت حذف شد.");
    } catch (e) {
      console.error("Failed to delete highlight:", e);
      showToast("error", "حذف هایلایت ناموفق بود.");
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
    try {
      await deleteNote(noteId);
      setConfirmDeleteNoteId(null);
      await loadNotes();
      showToast("success", "یادداشت حذف شد.");
    } catch (e) {
      console.error("Failed to delete note:", e);
      showToast("error", "حذف یادداشت ناموفق بود.");
    }
  };

  const handleSaveNote = async (content: string) => {
    if (!activePageId || !section) return;
    try {
      if (editingNote) {
        await updateNote(editingNote.id, { content });
        showToast("success", "یادداشت به‌روزرسانی شد.");
      } else {
        await createNote({
          bookId: section.bookSlug,
          sectionId: section.slug,
          pageId: activePageId,
          content,
        });
        showToast("success", "یادداشت جدید ذخیره شد.");
      }
      setShowNoteModal(false);
      setEditingNote(null);
      await loadNotes();
    } catch (e) {
      console.error("Failed to save note:", e);
      throw e;
    }
  };

  const handleFontSizeChange = (value: number) => {
    const clamped = Math.min(24, Math.max(12, Math.round(value)));
    setFontSize(clamped);
    persistSetting("fontSize", clamped);
    document.documentElement.style.setProperty("--font-size-base", `${clamped}px`);
  };

  const handleLineHeightChange = (value: number) => {
    const rounded = Math.round(Math.min(2.5, Math.max(1.2, value)) * 10) / 10;
    setLineHeight(rounded);
    persistSetting("lineHeight", rounded);
    document.documentElement.style.setProperty("--line-height-base", rounded.toString());
  };

  const handleMeasureWidthChange = (value: number) => {
    const clamped = Math.min(100, Math.max(40, Math.round(value)));
    setMeasureWidth(clamped);
    persistSetting("measureWidth", clamped);
    document.documentElement.style.setProperty("--measure-width", `${clamped}ch`);
  };

  const handleResetTypography = () => {
    handleFontSizeChange(DEFAULT_SETTINGS.fontSize);
    handleLineHeightChange(DEFAULT_SETTINGS.lineHeight);
    handleMeasureWidthChange(DEFAULT_SETTINGS.measureWidth);
    showToast("success", "تنظیمات تایپوگرافی به حالت پیش‌فرض بازگشت.");
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await downloadExport();
      showToast("success", "فایل پشتیبان با موفقیت دانلود شد.");
    } catch (e) {
      console.error("Export failed:", e);
      showToast("error", `خروجی گرفتن ناموفق بود: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setExporting(false);
    }
  };

  const handleImportFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const payload = await readImportFile(file);
      const preview = await previewImport(payload);
      setImportPreview(preview);
      setImportPayload(payload);
      setImportResult(null);
      setShowImportDialog(true);
    } catch (err) {
      showToast("error", `فایل نامعتبر است: ${err instanceof Error ? err.message : String(err)}`);
    }
    e.target.value = "";
  };

  const handleImportCancel = () => {
    setShowImportDialog(false);
    setImportPreview(null);
    setImportPayload(null);
  };

  const handleImportConfirm = async () => {
    if (!importPreview || !importPayload) return;
    setImporting(true);
    try {
      const result = await importData(importPayload, { merge: true });
      if (result.errors.length > 0) {
        showToast(
          "error",
          `وارد کردن با خطا مواجه شد: ${result.errors.slice(0, 2).join("، ")}`
        );
      } else {
        showToast(
          "success",
          `بازیابی انجام شد: ${result.inserted} افزوده، ${result.updated} به‌روزرسانی`
        );
      }
      setImportResult({
        inserted: result.inserted,
        updated: result.updated,
        skipped: result.skipped,
        errors: result.errors,
      });
    } catch (e) {
      console.error("Import failed:", e);
      showToast("error", `وارد کردن ناموفق بود: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setImporting(false);
      setShowImportDialog(false);
      setImportPreview(null);
      setImportPayload(null);
    }
  };

  const getTabCount = (id: StudyTab): number | null => {
    if (id === "notes" && notes.length > 0) return notes.length;
    if (id === "bookmarks" && bookmarks.length > 0) return bookmarks.length;
    if (id === "highlights" && highlights.length > 0) return highlights.length;
    return null;
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case "toc":
        return (
          <div className="space-y-6 animate-fade-in">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold text-primary">صفحات این بخش</h3>
                <span className="text-xs font-mono text-tertiary">{pages.length} صفحه</span>
              </div>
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
                        className={`px-2.5 py-2 rounded-xl text-xs sm:text-sm border transition-fast text-center cursor-pointer ${
                          isCurrent
                            ? "bg-accent-light text-accent border-accent/60 font-bold shadow-xs"
                            : "bg-surface-hover/70 text-primary border-divider hover:border-accent/40 hover:bg-surface-hover"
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
                <h4 className="text-base font-bold text-primary mb-3">بخش‌های کتاب</h4>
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
                          className={`w-full text-right px-3 py-2.5 rounded-xl text-sm transition-fast flex items-center justify-between gap-2 cursor-pointer ${
                            isCurrentSec
                              ? "bg-accent-light text-accent font-semibold border border-accent/25"
                              : "text-primary hover:bg-surface-hover border border-transparent"
                          }`}
                        >
                          <span className="truncate">{sec.title}</span>
                          {isCurrentSec && (
                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-surface text-accent shrink-0">
                              در حال مطالعه
                            </span>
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
          <div className="space-y-4 animate-fade-in">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-primary">یادداشت‌ها</h3>
              <Button variant="primary" size="sm" onClick={handleAddNote} disabled={!activePageId}>
                + افزودن یادداشت
              </Button>
            </div>

            <div className="inline-flex rounded-xl bg-surface-hover p-1 border border-divider">
              <button
                type="button"
                onClick={() => setNotesScope("page")}
                className={`px-3 py-1 text-xs rounded-lg transition-fast cursor-pointer ${
                  notesScope === "page" ? "bg-surface text-primary font-semibold shadow-xs" : "text-secondary hover:text-primary"
                }`}
              >
                صفحهٔ فعلی
              </button>
              <button
                type="button"
                onClick={() => setNotesScope("book")}
                className={`px-3 py-1 text-xs rounded-lg transition-fast cursor-pointer ${
                  notesScope === "book" ? "bg-surface text-primary font-semibold shadow-xs" : "text-secondary hover:text-primary"
                }`}
              >
                کل کتاب
              </button>
            </div>

            {notes.length === 0 ? (
              <div className="text-center py-10 px-4 rounded-2xl border border-dashed border-divider text-tertiary">
                <svg className="mx-auto h-10 w-10 mb-3 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                <p className="text-sm text-secondary font-medium">
                  {notesScope === "book"
                    ? "هنوز یادداشتی برای این کتاب ثبت نشده است."
                    : "هنوز یادداشتی برای این صفحه ثبت نشده است."}
                </p>
                <p className="text-xs mt-1">برای ثبت نکتهٔ جدید، دکمهٔ «افزودن یادداشت» را بزنید.</p>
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
                  const isConfirming = confirmDeleteNoteId === note.id;

                  return (
                    <li key={note.id} className="p-3.5 bg-surface-hover/70 rounded-xl border border-divider space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm text-primary leading-relaxed whitespace-pre-wrap flex-1">
                          {note.content}
                        </p>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <IconButton
                            label="ویرایش یادداشت"
                            onClick={() => handleEditNote(note)}
                            className="text-secondary hover:text-primary"
                            size="sm"
                          >
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </IconButton>
                          <IconButton
                            label="حذف یادداشت"
                            onClick={() => setConfirmDeleteNoteId(isConfirming ? null : note.id)}
                            className="text-secondary hover:text-error"
                            size="sm"
                          >
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </IconButton>
                        </div>
                      </div>

                      {isConfirming && (
                        <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-error-bg border border-error/30 text-xs animate-fade-in">
                          <span className="text-error font-medium">حذف شود؟</span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDeleteNote(note.id)}
                              className="px-2.5 py-1 rounded-md bg-error text-white font-medium hover:opacity-90 transition-fast cursor-pointer"
                            >
                              تأیید حذف
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteNoteId(null)}
                              className="px-2.5 py-1 rounded-md bg-surface text-secondary border border-divider hover:text-primary transition-fast cursor-pointer"
                            >
                              انصراف
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="text-xs text-tertiary flex items-center justify-between gap-2 pt-1 border-t border-divider/60">
                        <button
                          type="button"
                          onClick={() => jumpToLocation(note.sectionId, note.pageId)}
                          className="text-accent hover:underline focus:outline-none truncate cursor-pointer"
                        >
                          {sectionTitle} • صفحه {sourcePage}
                        </button>
                        <span className="shrink-0">{new Date(note.updatedAt).toLocaleDateString("fa-IR")}</span>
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
          <div className="space-y-4 animate-fade-in">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-primary">کتاب‌نماها</h3>
              <Button
                variant={currentPageBookmark ? "secondary" : "primary"}
                size="sm"
                onClick={handleToggleCurrentBookmark}
                disabled={!activePageId}
              >
                {currentPageBookmark ? "حذف کتاب‌نمای صفحه" : "+ نشانه‌گذاری صفحه"}
              </Button>
            </div>

            {bookmarks.length === 0 ? (
              <div className="text-center py-10 px-4 rounded-2xl border border-dashed border-divider text-tertiary">
                <svg className="mx-auto h-10 w-10 mb-3 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                </svg>
                <p className="text-sm text-secondary font-medium">هنوز کتاب‌نمایی برای این کتاب ثبت نشده است.</p>
                <p className="text-xs mt-1">برای نشانه‌گذاری صفحهٔ فعلی، دکمهٔ بالا یا آیکون نوار ابزار را بزنید.</p>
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
                      className={`p-3 rounded-xl border transition-fast flex items-center justify-between gap-2 ${
                        isCurrent
                          ? "bg-accent-light/70 border-accent/45"
                          : "bg-surface-hover/70 border-divider hover:border-accent/40"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleJumpToBookmark(bookmark)}
                        className="flex-1 text-right min-w-0 focus:outline-none cursor-pointer"
                      >
                        <p className="font-semibold text-sm text-primary truncate">{sectionTitle}</p>
                        <p className="text-xs text-secondary mt-0.5">
                          صفحه {sourcePage} • {new Date(bookmark.updatedAt).toLocaleDateString("fa-IR")}
                        </p>
                      </button>
                      <IconButton
                        label="حذف کتاب‌نما"
                        onClick={() => handleDeleteBookmark(bookmark.id)}
                        className="text-secondary hover:text-error shrink-0"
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
          <div className="space-y-4 animate-fade-in">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-primary">هایلایت‌ها</h3>
              <div className="inline-flex rounded-xl bg-surface-hover p-1 border border-divider">
                <button
                  type="button"
                  onClick={() => setHighlightsScope("page")}
                  className={`px-3 py-1 text-xs rounded-lg transition-fast cursor-pointer ${
                    highlightsScope === "page" ? "bg-surface text-primary font-semibold shadow-xs" : "text-secondary hover:text-primary"
                  }`}
                >
                  صفحهٔ فعلی
                </button>
                <button
                  type="button"
                  onClick={() => setHighlightsScope("book")}
                  className={`px-3 py-1 text-xs rounded-lg transition-fast cursor-pointer ${
                    highlightsScope === "book" ? "bg-surface text-primary font-semibold shadow-xs" : "text-secondary hover:text-primary"
                  }`}
                >
                  کل کتاب
                </button>
              </div>
            </div>

            {highlights.length === 0 ? (
              <div className="text-center py-10 px-4 rounded-2xl border border-dashed border-divider text-tertiary">
                <svg className="mx-auto h-10 w-10 mb-3 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
                <p className="text-sm text-secondary font-medium">
                  {highlightsScope === "book"
                    ? "هنوز هایلایتی برای این کتاب ثبت نشده است."
                    : "هنوز هایلایتی برای این صفحه ثبت نشده است."}
                </p>
                <p className="text-xs mt-1">بخشی از متن را انتخاب کنید و رنگ دلخواه را بزنید.</p>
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
                      className="p-3 rounded-xl bg-surface-hover/70 border border-divider hover:border-accent/40 transition-fast flex items-start gap-2.5"
                    >
                      <span
                        className="w-1.5 self-stretch rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <button
                        type="button"
                        onClick={() => jumpToLocation(item.sectionId, item.pageId, item.id)}
                        className="flex-1 text-right min-w-0 focus:outline-none cursor-pointer"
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
                        className="text-secondary hover:text-error shrink-0"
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
          <div className="space-y-6 animate-fade-in">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-primary">تنظیمات مطالعه</h3>
              <button
                type="button"
                onClick={handleResetTypography}
                className="text-xs text-accent hover:underline font-medium cursor-pointer"
              >
                بازگشت به پیش‌فرض
              </button>
            </div>

            <div className="space-y-4">
              {/* Font size */}
              <div className="p-3.5 rounded-xl bg-surface-hover/60 border border-divider/80 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="reader-font-size" className="text-sm font-medium text-primary">
                    اندازهٔ قلم
                  </label>
                  <span className="text-xs font-mono font-semibold text-accent bg-accent-light px-2 py-0.5 rounded-md">
                    {fontSize}px
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <IconButton
                    label="کاهش اندازه فونت"
                    size="sm"
                    onClick={() => handleFontSizeChange(fontSize - 1)}
                    disabled={fontSize <= 12}
                    className="border border-divider bg-surface"
                  >
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                    </svg>
                  </IconButton>
                  <input
                    id="reader-font-size"
                    type="range"
                    min={12}
                    max={24}
                    step={1}
                    value={fontSize}
                    onChange={(e) => handleFontSizeChange(Number(e.target.value))}
                    className="reader-range flex-1"
                  />
                  <IconButton
                    label="افزایش اندازه فونت"
                    size="sm"
                    onClick={() => handleFontSizeChange(fontSize + 1)}
                    disabled={fontSize >= 24}
                    className="border border-divider bg-surface"
                  >
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                  </IconButton>
                </div>
              </div>

              {/* Line height */}
              <div className="p-3.5 rounded-xl bg-surface-hover/60 border border-divider/80 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="reader-line-height" className="text-sm font-medium text-primary">
                    فاصلهٔ خطوط
                  </label>
                  <span className="text-xs font-mono font-semibold text-accent bg-accent-light px-2 py-0.5 rounded-md">
                    {lineHeight.toFixed(1)}
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <IconButton
                    label="کاهش فاصله خطوط"
                    size="sm"
                    onClick={() => handleLineHeightChange(lineHeight - 0.1)}
                    disabled={lineHeight <= 1.2}
                    className="border border-divider bg-surface"
                  >
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                    </svg>
                  </IconButton>
                  <input
                    id="reader-line-height"
                    type="range"
                    min={1.2}
                    max={2.5}
                    step={0.1}
                    value={lineHeight}
                    onChange={(e) => handleLineHeightChange(Number(e.target.value))}
                    className="reader-range flex-1"
                  />
                  <IconButton
                    label="افزایش فاصله خطوط"
                    size="sm"
                    onClick={() => handleLineHeightChange(lineHeight + 0.1)}
                    disabled={lineHeight >= 2.5}
                    className="border border-divider bg-surface"
                  >
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                  </IconButton>
                </div>
              </div>

              {/* Measure width */}
              <div className="p-3.5 rounded-xl bg-surface-hover/60 border border-divider/80 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="reader-measure-width" className="text-sm font-medium text-primary">
                    عرض ستون متن
                  </label>
                  <span className="text-xs font-mono font-semibold text-accent bg-accent-light px-2 py-0.5 rounded-md">
                    {measureWidth}ch
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <IconButton
                    label="کاهش عرض متن"
                    size="sm"
                    onClick={() => handleMeasureWidthChange(measureWidth - 5)}
                    disabled={measureWidth <= 40}
                    className="border border-divider bg-surface"
                  >
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                    </svg>
                  </IconButton>
                  <input
                    id="reader-measure-width"
                    type="range"
                    min={40}
                    max={100}
                    step={5}
                    value={measureWidth}
                    onChange={(e) => handleMeasureWidthChange(Number(e.target.value))}
                    className="reader-range flex-1"
                  />
                  <IconButton
                    label="افزایش عرض متن"
                    size="sm"
                    onClick={() => handleMeasureWidthChange(measureWidth + 5)}
                    disabled={measureWidth >= 100}
                    className="border border-divider bg-surface"
                  >
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                  </IconButton>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-divider space-y-3">
              <h4 className="text-sm font-bold text-primary">پشتیبان‌گیری و بازیابی (JSON)</h4>

              <div className="flex flex-col gap-2">
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={handleExport}
                  disabled={exporting}
                  loading={exporting}
                >
                  {exporting ? "در حال تهیه خروجی..." : "خروجی گرفتن داده‌ها"}
                </Button>

                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={() => fileInputRef.current?.click()}
                >
                  وارد کردن داده‌ها
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  onChange={handleImportFileSelect}
                  className="hidden"
                />
              </div>

              {showImportDialog && importPreview && (
                <div className="p-3.5 bg-surface-hover rounded-xl border border-divider space-y-2.5 animate-scale-in">
                  <h5 className="font-semibold text-sm text-primary">پیش‌نمایش بازیابی:</h5>
                  <div className="text-xs text-secondary space-y-1">
                    <div>یادداشت‌ها: {importPreview.recordCounts.notes} ({importPreview.conflicts.notes} تداخل)</div>
                    <div>هایلایت‌ها: {importPreview.recordCounts.highlights} ({importPreview.conflicts.highlights} تداخل)</div>
                    <div>کتاب‌نماها: {importPreview.recordCounts.bookmarks} ({importPreview.conflicts.bookmarks} تداخل)</div>
                    <div>صفحات خوانده‌شده: {importPreview.recordCounts.readPages}</div>
                    <div>موقعیت‌های مطالعه: {importPreview.recordCounts.readingPositions}</div>
                  </div>
                  <div className="flex gap-2 pt-1">
                    <Button variant="primary" size="sm" onClick={handleImportConfirm} disabled={importing} loading={importing}>
                      {importing ? "در حال بازیابی..." : "تأیید و وارد کردن"}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={handleImportCancel} disabled={importing}>
                      انصراف
                    </Button>
                  </div>
                </div>
              )}

              {importResult && (
                <div className="p-3.5 rounded-xl bg-surface-hover/60 border border-divider space-y-1 text-xs animate-fade-in">
                  <h5 className="font-semibold text-sm text-primary mb-1">نتیجهٔ بازیابی:</h5>
                  <div className="text-secondary space-y-0.5">
                    <div>افزوده شده: {importResult.inserted}</div>
                    <div>به‌روزرسانی شده: {importResult.updated}</div>
                    <div>رد شده: {importResult.skipped}</div>
                    {importResult.errors.length > 0 && (
                      <div className="text-error mt-1.5">
                        خطاها: {importResult.errors.slice(0, 3).join("، ")}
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

  return (
    <>
      <Drawer
        open={isOpen}
        onClose={close}
        position={resolvedPosition}
        title={resolvedPosition === "right" ? "پانل مطالعه" : undefined}
        mobileFullWidth={true}
      >
        <div className="flex flex-col h-full min-h-0">
          {/* Desktop / Tablet Top Tab Bar */}
          {resolvedPosition === "right" && (
            <nav className="border-b border-divider shrink-0 bg-surface" aria-label="برگه‌های پانل مطالعه">
              <ul className="flex" role="tablist">
                {tabs.map((tab) => {
                  const count = getTabCount(tab.id);
                  const isActive = activeTab === tab.id;
                  return (
                    <li key={tab.id} role="presentation" className="flex-1 min-w-0">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-label={tab.label}
                        onClick={() => setActiveTab(tab.id)}
                        className={`
                          relative w-full flex flex-col items-center gap-1 px-1 py-2.5 text-[11px] font-medium transition-fast
                          border-b-2 cursor-pointer whitespace-nowrap
                          ${isActive
                            ? "border-accent text-accent bg-accent-light/40"
                            : "border-transparent text-tertiary hover:text-secondary hover:bg-surface-hover/50"
                          }
                        `}
                      >
                        <span className="relative">
                          {tab.icon}
                          {count !== null && (
                            <span className="absolute -top-1.5 -left-2 min-w-[16px] h-4 px-1 rounded-full bg-accent text-inverse text-[10px] font-mono flex items-center justify-center">
                              {count}
                            </span>
                          )}
                        </span>
                        <span className="truncate max-w-full">{tab.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>
          )}

          {/* Inline Feedback Toast */}
          {feedback && (
            <div
              role="status"
              className={`mx-4 mt-3 px-3 py-2 rounded-xl text-xs font-medium border flex items-center justify-between gap-2 shrink-0 animate-fade-in ${
                feedback.type === "error"
                  ? "bg-error-bg text-error border-error/30"
                  : "bg-success-bg text-success border-success/30"
              }`}
            >
              <span>{feedback.text}</span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="opacity-70 hover:opacity-100 cursor-pointer"
                aria-label="بستن پیام"
              >
                ✕
              </button>
            </div>
          )}

          {/* Tab Content */}
          <div className="flex-1 overflow-y-auto p-4" role="tabpanel" aria-label={tabs.find((t) => t.id === activeTab)?.label}>
            {renderTabContent()}
          </div>

          {/* Mobile Bottom Tab Bar */}
          {resolvedPosition === "bottom" && (
            <nav className="border-t border-divider shrink-0 bg-surface/95 backdrop-blur-sm" aria-label="برگه‌های پانل مطالعه">
              <ul className="flex" role="tablist">
                {tabs.map((tab) => {
                  const count = getTabCount(tab.id);
                  const isActive = activeTab === tab.id;
                  return (
                    <li key={tab.id} role="presentation" className="flex-1 min-w-0">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-label={tab.label}
                        onClick={() => setActiveTab(tab.id)}
                        className={`
                          w-full flex flex-col items-center gap-1 px-1 py-2 text-[11px] font-medium transition-fast cursor-pointer
                          ${isActive
                            ? "text-accent bg-accent-light/30"
                            : "text-tertiary hover:text-secondary"
                          }
                        `}
                      >
                        <span className="relative">
                          {tab.icon}
                          {count !== null && (
                            <span className="absolute -top-1.5 -left-2 min-w-[16px] h-4 px-1 rounded-full bg-accent text-inverse text-[10px] font-mono flex items-center justify-center">
                              {count}
                            </span>
                          )}
                        </span>
                        <span className="truncate max-w-full">{tab.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>
          )}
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
