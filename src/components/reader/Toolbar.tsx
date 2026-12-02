"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useTheme } from "@/lib/theme";
import { IconButton } from "@/components/ui/IconButton";
import { useStudyDrawer } from "@/lib/studyDrawerContext";
import { usePageContext } from "./PageObserver";
import { useSaveStatus } from "@/lib/storage/state";
import { bookUrl, PageManifest } from "@/lib/books";
import {
  createBookmark,
  getBookmarkByPage,
  deleteBookmark,
  markPageRead,
  isPageRead as checkIsPageRead,
} from "@/lib/storage";
import { BOOKMARKS_CHANGED_EVENT, notifyBookmarksChanged } from "@/lib/hooks/useReadingProgress";
import { ContentSearchModal } from "@/components/ui/ContentSearchModal";

interface ToolbarProps {
  bookSlug: string;
  sectionSlug: string;
  pages?: PageManifest[];
}

function normalizeDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0x06f0 + 0x30))
    .replace(/[٠-٩]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0x0660 + 0x30));
}

export function Toolbar({ bookSlug, sectionSlug, pages = [] }: ToolbarProps) {
  const { theme, toggleTheme } = useTheme();
  const { isOpen: studyDrawerOpen, toggle: toggleStudyDrawer } = useStudyDrawer();
  const { activePageId, activePageIndex, totalPages } = usePageContext();
  const { isSaving, isSaved, hasError } = useSaveStatus();

  const [scrolled, setScrolled] = useState(false);
  const [showPageInput, setShowPageInput] = useState(false);
  const [pageInputValue, setPageInputValue] = useState("");
  const [linkCopied, setLinkCopied] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [isRead, setIsRead] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      } else if (!isTyping && e.key === "/") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const currentPage = activePageIndex >= 0 ? activePageIndex + 1 : 1;
  const progressPercent = Math.min(100, Math.max(0, (currentPage / Math.max(1, totalPages)) * 100));

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 16);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!activePageId) return;
    let cancelled = false;
    const sync = async () => {
      try {
        const [bookmark, read] = await Promise.all([
          getBookmarkByPage(bookSlug, sectionSlug, activePageId),
          checkIsPageRead(bookSlug, sectionSlug, activePageId),
        ]);
        if (!cancelled) {
          setIsBookmarked(Boolean(bookmark));
          setIsRead(read);
        }
      } catch (e) {
        console.warn("Failed to load page status:", e);
      }
    };
    sync();
    window.addEventListener(BOOKMARKS_CHANGED_EVENT, sync);
    return () => {
      cancelled = true;
      window.removeEventListener(BOOKMARKS_CHANGED_EVENT, sync);
    };
  }, [activePageId, bookSlug, sectionSlug]);

  const submitPageJump = () => {
    const normalized = normalizeDigits(pageInputValue).trim();
    const page = parseInt(normalized, 10);
    if (!isNaN(page) && page >= 1 && page <= totalPages) {
      const targetPage = pages[page - 1];
      if (targetPage) {
        const element = document.querySelector(`[data-page-id="${targetPage.id}"]`);
        element?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
    setShowPageInput(false);
    setPageInputValue("");
  };

  const handlePageJumpKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      submitPageJump();
    } else if (e.key === "Escape") {
      setShowPageInput(false);
      setPageInputValue("");
    }
  };

  const handleCopyLink = async () => {
    const url = activePageId
      ? `${window.location.origin}${window.location.pathname}#page-${activePageId}`
      : window.location.href;

    try {
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    } catch (e) {
      console.warn("Failed to copy link:", e);
    }
  };

  const handleToggleBookmark = async () => {
    if (!activePageId) return;
    try {
      if (isBookmarked) {
        const bookmark = await getBookmarkByPage(bookSlug, sectionSlug, activePageId);
        if (bookmark) {
          await deleteBookmark(bookmark.id);
          setIsBookmarked(false);
          notifyBookmarksChanged();
        }
      } else {
        await createBookmark({
          bookId: bookSlug,
          sectionId: sectionSlug,
          pageId: activePageId,
        });
        setIsBookmarked(true);
        notifyBookmarksChanged();
      }
    } catch (e) {
      console.error("Failed to toggle bookmark:", e);
    }
  };

  const handleMarkAsRead = async () => {
    if (!activePageId || isRead) return;
    try {
      await markPageRead(bookSlug, sectionSlug, activePageId);
      setIsRead(true);
    } catch (e) {
      console.error("Failed to mark as read:", e);
    }
  };

  return (
    <header
      className={`
        no-print fixed top-0 left-0 right-0 z-fixed h-toolbar transition-all duration-normal
        ${
          scrolled
            ? "bg-surface/90 backdrop-blur-md shadow-sm border-b border-divider/80"
            : "bg-env/85 backdrop-blur-sm border-b border-divider/40"
        }
      `}
      role="banner"
    >
      <div className="container h-full flex items-center justify-between gap-2 sm:gap-3">
        {/* Start (Right in RTL): Back to Book */}
        <div className="flex items-center gap-1.5 shrink-0">
          <Link
            href={bookUrl(bookSlug)}
            aria-label="بازگشت به صفحهٔ کتاب"
            className="group inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-xl text-sm font-medium text-secondary hover:text-primary hover:bg-surface-hover transition-fast focus-ring no-underline"
          >
            <svg className="h-4.5 w-4.5 sm:h-5 sm:w-5 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
            <span className="hidden sm:inline">فهرست کتاب</span>
          </Link>
        </div>

        {/* Center: Save Status + Page Indicator */}
        <div className="flex-1 flex items-center justify-center gap-2 sm:gap-3 min-w-0">
          {/* Save Status Indicator */}
          <div className="hidden md:flex items-center min-w-[88px] justify-end">
            {isSaving && (
              <span className="flex items-center gap-1.5 text-xs text-secondary animate-fade-in">
                <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                <span>در حال ذخیره...</span>
              </span>
            )}
            {isSaved && (
              <span className="flex items-center gap-1 text-xs text-success animate-fade-in">
                <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span>ذخیره شد</span>
              </span>
            )}
            {hasError && (
              <span className="flex items-center gap-1 text-xs text-error animate-fade-in">
                <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                <span>خطای ذخیره</span>
              </span>
            )}
          </div>

          {/* Page Indicator / Jump Input */}
          <div className="flex items-center">
            {showPageInput ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitPageJump();
                }}
                className="flex items-center gap-1.5 bg-surface border border-accent/60 rounded-full px-2.5 py-1 shadow-xs animate-scale-in"
              >
                <input
                  type="text"
                  inputMode="numeric"
                  value={pageInputValue}
                  onChange={(e) => setPageInputValue(e.target.value)}
                  onKeyDown={handlePageJumpKeyDown}
                  onBlur={() => {
                    setShowPageInput(false);
                    setPageInputValue("");
                  }}
                  placeholder={String(currentPage)}
                  autoFocus
                  className="w-10 text-center text-xs sm:text-sm font-mono bg-transparent text-primary focus:outline-none"
                  aria-label={`برو به صفحه (1 تا ${totalPages})`}
                />
                <span className="text-tertiary text-xs whitespace-nowrap">از {totalPages}</span>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setShowPageInput(true)}
                className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1 rounded-full bg-surface border border-divider/90 hover:border-accent/60 hover:bg-surface-hover shadow-xs transition-fast focus-ring text-xs sm:text-sm text-primary tabular-nums"
                aria-label={`صفحه فعلی: ${currentPage} از ${totalPages} — برای پرش کلیک کنید`}
                title="پرش به صفحه"
              >
                <span className="font-mono font-bold text-accent">{currentPage}</span>
                <span className="text-tertiary">/</span>
                <span className="font-mono text-secondary">{totalPages}</span>
              </button>
            )}
          </div>
        </div>

        {/* End (Left in RTL): Reader Tools */}
        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
          <IconButton
            label="جستجو در متن (Ctrl+K)"
            onClick={() => setSearchOpen(true)}
            className="!w-8 !h-8 sm:!w-9 sm:!h-9 text-secondary hover:text-primary"
            title="جستجو در متن (Ctrl+K)"
          >
            <svg className="h-4.5 w-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </IconButton>

          <IconButton
            label={isBookmarked ? "حذف کتاب‌نما" : "افزودن کتاب‌نما"}
            onClick={handleToggleBookmark}
            className={`!w-8 !h-8 sm:!w-9 sm:!h-9 ${isBookmarked ? "text-accent bg-accent-light" : "text-secondary hover:text-primary"}`}
            title={isBookmarked ? "حذف کتاب‌نما" : "افزودن کتاب‌نما"}
          >
            <svg
              className="h-4.5 w-4.5"
              fill={isBookmarked ? "currentColor" : "none"}
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
            </svg>
          </IconButton>

          <IconButton
            label={isRead ? "خوانده شده" : "علامت‌زدن به عنوان خوانده‌شده"}
            onClick={handleMarkAsRead}
            className={`!w-8 !h-8 sm:!w-9 sm:!h-9 ${isRead ? "text-success bg-success-bg" : "text-secondary hover:text-primary"}`}
            title={isRead ? "خوانده شده" : "علامت‌زدن به عنوان خوانده‌شده"}
          >
            <svg className="h-4.5 w-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </IconButton>

          <IconButton
            label={linkCopied ? "لینک کپی شد" : "کپی لینک صفحه"}
            onClick={handleCopyLink}
            className={`!w-8 !h-8 sm:!w-9 sm:!h-9 ${linkCopied ? "text-success bg-success-bg" : "text-secondary hover:text-primary"}`}
            title={linkCopied ? "لینک کپی شد!" : "کپی لینک صفحه"}
          >
            {linkCopied ? (
              <svg className="h-4.5 w-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg className="h-4.5 w-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
              </svg>
            )}
          </IconButton>

          <IconButton
            label={`تغییر تم به ${theme === "light" ? "حالت تاریک" : "حالت روشن"}`}
            onClick={toggleTheme}
            className="!w-8 !h-8 sm:!w-9 sm:!h-9 text-secondary hover:text-primary"
            title={theme === "light" ? "حالت تاریک (T)" : "حالت روشن (T)"}
          >
            {theme === "light" ? (
              <svg className="h-4.5 w-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
              </svg>
            ) : (
              <svg className="h-4.5 w-4.5 text-warning" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            )}
          </IconButton>

          <IconButton
            label={studyDrawerOpen ? "بستن پانل مطالعه" : "باز کردن پانل مطالعه"}
            onClick={toggleStudyDrawer}
            className={`!w-8 !h-8 sm:!w-9 sm:!h-9 ${studyDrawerOpen ? "text-accent bg-accent-light" : "text-secondary hover:text-primary"}`}
            title="پانل مطالعه و تنظیمات (D)"
          >
            <svg className="h-4.5 w-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </IconButton>
        </div>
      </div>

      {/* Subtle Reading Progress Bar */}
      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-divider/50" aria-hidden="true">
        <div
          className="h-full bg-accent transition-all duration-slow ease-out"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <ContentSearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        bookSlug={bookSlug}
      />
    </header>
  );
}
