"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  ReactNode,
} from "react";
import { PageManifest } from "@/lib/books";
import { getReadingPosition, saveReadingPosition } from "@/lib/storage";
import { notifyProgressChanged } from "@/lib/hooks/useReadingProgress";

interface PageContextType {
  activePageId: string | null;
  activePageIndex: number;
  totalPages: number;
  pages: PageManifest[];
  setActivePage: (pageId: string, index: number) => void;
}

const PageContext = createContext<PageContextType | null>(null);

export function PageProvider({
  children,
  pages,
}: {
  children: ReactNode;
  pages: PageManifest[];
}) {
  const [activePageId, setActivePageId] = useState<string | null>(pages[0]?.id ?? null);
  const [activePageIndex, setActivePageIndex] = useState(pages.length > 0 ? 0 : -1);
  const totalPages = pages.length || 1;

  const setActivePage = useCallback((pageId: string, index: number) => {
    setActivePageId(pageId);
    setActivePageIndex(index);
    if (typeof window !== "undefined") {
      const targetHash = `#page-${pageId}`;
      if (window.location.hash !== targetHash) {
        window.history.replaceState(null, "", targetHash);
      }
    }
  }, []);

  return (
    <PageContext.Provider value={{ activePageId, activePageIndex, totalPages, pages, setActivePage }}>
      {children}
    </PageContext.Provider>
  );
}

export function usePageContext() {
  const context = useContext(PageContext);
  if (!context) {
    throw new Error("usePageContext must be used within a PageProvider");
  }
  return context;
}

interface PageObserverProps {
  pages: PageManifest[];
  bookSlug?: string;
  sectionSlug?: string;
}

function computeScrollPercent(activeIndex: number, totalPages: number): number {
  if (typeof window === "undefined") return 0;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  if (docHeight > 0) {
    return Math.min(100, Math.max(0, Math.round((window.scrollY / docHeight) * 100)));
  }
  if (totalPages <= 0) return 100;
  return Math.min(100, Math.max(0, Math.round(((activeIndex + 1) / totalPages) * 100)));
}

export function PageObserver({ pages, bookSlug, sectionSlug }: PageObserverProps) {
  const { activePageId, activePageIndex, setActivePage } = usePageContext();
  const ratiosRef = useRef<Map<string, number>>(new Map());
  const restoredRef = useRef(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const container = document.getElementById("page-content");
    if (!container) return;

    const pageElements = container.querySelectorAll("[data-page-id]");
    if (pageElements.length === 0) return;

    const ratios = ratiosRef.current;
    ratios.clear();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.target.getAttribute("data-page-id");
          if (id) {
            ratios.set(id, entry.isIntersecting ? entry.intersectionRatio : 0);
          }
        }

        let bestPageId: string | null = null;
        let maxRatio = 0;

        for (const [id, ratio] of ratios.entries()) {
          if (ratio > maxRatio) {
            maxRatio = ratio;
            bestPageId = id;
          }
        }

        if (bestPageId) {
          const index = pages.findIndex((p) => p.id === bestPageId);
          setActivePage(bestPageId, index);
        }
      },
      {
        root: null,
        rootMargin: "-15% 0px -45% 0px",
        threshold: [0, 0.1, 0.25, 0.5, 0.75, 1.0],
      }
    );

    pageElements.forEach((el) => observer.observe(el));

    return () => {
      observer.disconnect();
      ratios.clear();
    };
  }, [pages, setActivePage]);

  // Restore initial position from URL hash or saved reading position
  useEffect(() => {
    if (typeof window === "undefined" || restoredRef.current) return;
    restoredRef.current = true;

    const hash = window.location.hash;
    if (hash.startsWith("#page-")) {
      const pageId = hash.slice(6);
      const element = document.querySelector(`[data-page-id="${pageId}"]`);
      if (element) {
        element.scrollIntoView({ behavior: "auto", block: "start" });
        const index = pages.findIndex((p) => p.id === pageId);
        if (index >= 0) {
          setActivePage(pageId, index);
        }
      }
      return;
    }

    if (!bookSlug || !sectionSlug) return;
    let cancelled = false;

    (async () => {
      try {
        const saved = await getReadingPosition(bookSlug, sectionSlug);
        if (cancelled || !saved) return;

        if (saved.scrollY > 0) {
          window.scrollTo({ top: saved.scrollY, behavior: "auto" });
        } else if (saved.pageId) {
          const el = document.querySelector(`[data-page-id="${saved.pageId}"]`);
          el?.scrollIntoView({ behavior: "auto", block: "start" });
        }

        if (saved.pageId) {
          const index = pages.findIndex((p) => p.id === saved.pageId);
          if (index >= 0) {
            setActivePage(saved.pageId, index);
          }
        }
      } catch (e) {
        console.warn("Failed to restore reading position:", e);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [pages, bookSlug, sectionSlug, setActivePage]);

  // Debounced auto-save reading position on scroll or active page change
  useEffect(() => {
    if (typeof window === "undefined" || !bookSlug || !sectionSlug) return;

    const scheduleSave = () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = setTimeout(async () => {
        const pageId = activePageId || pages[0]?.id;
        if (!pageId) return;
        const percent = computeScrollPercent(
          activePageIndex >= 0 ? activePageIndex : 0,
          pages.length
        );
        try {
          await saveReadingPosition({
            bookId: bookSlug,
            sectionId: sectionSlug,
            pageId,
            scrollY: Math.round(window.scrollY),
            percent,
          });
          notifyProgressChanged();
        } catch (e) {
          console.warn("Failed to save reading position:", e);
        }
      }, 600);
    };

    scheduleSave();
    window.addEventListener("scroll", scheduleSave, { passive: true });

    return () => {
      window.removeEventListener("scroll", scheduleSave);
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, [bookSlug, sectionSlug, activePageId, activePageIndex, pages]);

  return null;
}
