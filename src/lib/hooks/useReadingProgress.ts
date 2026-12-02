"use client";

import { useState, useEffect, useCallback } from "react";
import {
  saveReadingPosition,
  getReadingPosition,
  getAllReadingPositions,
  deleteReadingPosition,
} from "@/lib/storage";

export const PROGRESS_CHANGED_EVENT = "books-reader:progress-changed";
export const BOOKMARKS_CHANGED_EVENT = "books-reader:bookmarks-changed";
export const HIGHLIGHTS_CHANGED_EVENT = "books-reader:highlights-changed";

export function notifyProgressChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(PROGRESS_CHANGED_EVENT));
  }
}

export function notifyBookmarksChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(BOOKMARKS_CHANGED_EVENT));
  }
}

export function notifyHighlightsChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(HIGHLIGHTS_CHANGED_EVENT));
  }
}

export interface ReadingProgress {
  bookId: string;
  sectionId: string;
  pageId: string;
  scrollY: number;
  percent: number;
  updatedAt: number;
}

export interface ContinueReadingData {
  bookId: string;
  sectionId: string;
  pageId: string;
  sectionTitle: string;
  bookTitle: string;
  progress: number;
  updatedAt: number;
}

// Serializable book manifest for client components (without MDX modules)
export interface BookManifestClient {
  id: string;
  slug: string;
  title: string;
  authors: string[];
  translator?: string;
  sourceEdition?: string;
  description?: string;
  cover?: string;
  sections: SectionClient[];
}

// Serializable section for client components
export interface SectionClient {
  id: string;
  slug: string;
  title: string;
  kind: "preface" | "chapter" | "glossary";
  status: "planned" | "in-progress" | "complete";
}

export function useReadingProgress(bookId?: string) {
  const getProgress = useCallback(
    async (bId: string, sId: string): Promise<ReadingProgress | undefined> => {
      if (typeof window === "undefined") return undefined;
      const pos = await getReadingPosition(bId, sId);
      if (!pos) return undefined;
      return {
        bookId: pos.bookId,
        sectionId: pos.sectionId,
        pageId: pos.pageId,
        scrollY: pos.scrollY,
        percent: pos.percent,
        updatedAt: pos.updatedAt,
      };
    },
    []
  );

  const getBookProgress = useCallback(
    async (bId?: string): Promise<ReadingProgress[]> => {
      if (typeof window === "undefined") return [];
      const targetBook = bId ?? bookId;
      const positions = await getAllReadingPositions(targetBook);
      return positions.map((pos) => ({
        bookId: pos.bookId,
        sectionId: pos.sectionId,
        pageId: pos.pageId,
        scrollY: pos.scrollY,
        percent: pos.percent,
        updatedAt: pos.updatedAt,
      }));
    },
    [bookId]
  );

  const saveProgress = useCallback(
    async (progress: Omit<ReadingProgress, "updatedAt">) => {
      await saveReadingPosition(progress);
      notifyProgressChanged();
    },
    []
  );

  const getContinueReading = useCallback(async (): Promise<ReadingProgress | null> => {
    if (typeof window === "undefined") return null;
    const positions = await getAllReadingPositions(bookId);
    if (positions.length === 0) return null;
    const latest = positions[0];
    return {
      bookId: latest.bookId,
      sectionId: latest.sectionId,
      pageId: latest.pageId,
      scrollY: latest.scrollY,
      percent: latest.percent,
      updatedAt: latest.updatedAt,
    };
  }, [bookId]);

  const clearProgress = useCallback(async (bId: string, sId?: string) => {
    if (typeof window === "undefined") return;
    await deleteReadingPosition(bId, sId);
    notifyProgressChanged();
  }, []);

  return {
    getProgress,
    getBookProgress,
    saveProgress,
    getContinueReading,
    clearProgress,
  };
}

// Hook for getting continue reading data with full book/section info
export function useContinueReading(
  books: readonly {
    id: string;
    slug: string;
    title: string;
    sections: readonly { id: string; slug: string; title: string }[];
  }[],
  filterBookSlug?: string
): ContinueReadingData | null {
  const [data, setData] = useState<ContinueReadingData | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      if (typeof window === "undefined") return;
      try {
        const positions = await getAllReadingPositions(filterBookSlug);
        if (cancelled) return;

        for (const pos of positions) {
          const book = books.find((b) => b.slug === pos.bookId || b.id === pos.bookId);
          if (!book) continue;
          const section = book.sections.find((s) => s.slug === pos.sectionId || s.id === pos.sectionId);
          if (!section) continue;

          setData({
            bookId: book.slug,
            sectionId: section.slug,
            pageId: pos.pageId,
            sectionTitle: section.title,
            bookTitle: book.title,
            progress: Math.round(pos.percent),
            updatedAt: pos.updatedAt,
          });
          return;
        }
        setData(null);
      } catch (e) {
        console.warn("Failed to load continue reading:", e);
      }
    };

    load();
    window.addEventListener(PROGRESS_CHANGED_EVENT, load);
    return () => {
      cancelled = true;
      window.removeEventListener(PROGRESS_CHANGED_EVENT, load);
    };
  }, [books, filterBookSlug]);

  return data;
}
