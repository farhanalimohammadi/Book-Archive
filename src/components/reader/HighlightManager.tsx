"use client";

import { useEffect, useRef, useState } from "react";
import {
  createHighlight,
  deleteHighlight,
  getHighlights,
  updateHighlight,
  type Highlight,
} from "@/lib/storage";
import {
  applyHighlightsToContainer,
  captureSelectionAnchor,
  type CapturedAnchor,
} from "@/lib/highlights/anchoring";
import {
  HIGHLIGHTS_CHANGED_EVENT,
  notifyHighlightsChanged,
} from "@/lib/hooks/useReadingProgress";

export const HIGHLIGHT_COLORS = [
  { label: "زرد", hex: "#FEF08A" },
  { label: "سبز", hex: "#BBF7D0" },
  { label: "آبی", hex: "#BAE6FD" },
  { label: "صورتی", hex: "#FBCFE8" },
] as const;

interface PopoverPos {
  top: number;
  left: number;
}

interface HighlightManagerProps {
  bookSlug: string;
  sectionSlug: string;
}

function clampPopoverPosition(rect: DOMRect): PopoverPos {
  const top = Math.max(68, rect.top - 56);
  const centerX = rect.left + rect.width / 2;
  const padding = 112;
  const left = Math.min(Math.max(padding, centerX), window.innerWidth - padding);
  return { top, left };
}

export function HighlightManager({ bookSlug, sectionSlug }: HighlightManagerProps) {
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [pendingAnchor, setPendingAnchor] = useState<CapturedAnchor | null>(null);
  const [selectionPos, setSelectionPos] = useState<PopoverPos | null>(null);
  const [editingHighlight, setEditingHighlight] = useState<Highlight | null>(null);
  const [editPos, setEditPos] = useState<PopoverPos | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;

    const syncHighlights = async () => {
      try {
        const items = await getHighlights({ bookId: bookSlug, sectionId: sectionSlug });
        if (cancelled) return;
        setHighlights(items);

        const container = document.getElementById("page-content");
        if (!container) return;

        const byPage = new Map<string, Highlight[]>();
        for (const h of items) {
          const list = byPage.get(h.pageId) || [];
          list.push(h);
          byPage.set(h.pageId, list);
        }

        const pageElements = container.querySelectorAll("[data-page-id]");
        pageElements.forEach((el) => {
          const pageId = el.getAttribute("data-page-id");
          if (!pageId) return;
          applyHighlightsToContainer(el, byPage.get(pageId) || []);
        });
      } catch (e) {
        console.warn("Failed to load highlights:", e);
      }
    };

    syncHighlights();
    window.addEventListener(HIGHLIGHTS_CHANGED_EVENT, syncHighlights);
    return () => {
      cancelled = true;
      window.removeEventListener(HIGHLIGHTS_CHANGED_EVENT, syncHighlights);
    };
  }, [bookSlug, sectionSlug]);

  useEffect(() => {
    const handleSelectionEnd = (e: Event) => {
      if (popoverRef.current?.contains(e.target as Node)) return;

      const selection = window.getSelection();
      if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
        setPendingAnchor(null);
        setSelectionPos(null);
        return;
      }

      const range = selection.getRangeAt(0);
      const container = document.getElementById("page-content");
      if (!container || !container.contains(range.commonAncestorContainer)) {
        setPendingAnchor(null);
        setSelectionPos(null);
        return;
      }

      const anchor = captureSelectionAnchor(range);
      if (!anchor) {
        setPendingAnchor(null);
        setSelectionPos(null);
        return;
      }

      const rect = range.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;

      setEditingHighlight(null);
      setEditPos(null);
      setPendingAnchor(anchor);
      setSelectionPos(clampPopoverPosition(rect));
    };

    const handleMarkClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (popoverRef.current?.contains(target)) return;

      const mark = target?.closest("mark[data-highlight-id]") as HTMLElement | null;
      if (!mark) {
        setEditingHighlight(null);
        setEditPos(null);
        return;
      }

      const id = mark.getAttribute("data-highlight-id");
      const found = highlights.find((h) => h.id === id);
      if (!found) return;

      e.stopPropagation();
      window.getSelection()?.removeAllRanges();
      setPendingAnchor(null);
      setSelectionPos(null);
      setEditingHighlight(found);
      setEditPos(clampPopoverPosition(mark.getBoundingClientRect()));
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPendingAnchor(null);
        setSelectionPos(null);
        setEditingHighlight(null);
        setEditPos(null);
      }
    };

    document.addEventListener("mouseup", handleSelectionEnd);
    document.addEventListener("touchend", handleSelectionEnd);
    document.addEventListener("keyup", handleSelectionEnd);
    document.addEventListener("click", handleMarkClick);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mouseup", handleSelectionEnd);
      document.removeEventListener("touchend", handleSelectionEnd);
      document.removeEventListener("keyup", handleSelectionEnd);
      document.removeEventListener("click", handleMarkClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [highlights]);

  const handleCreateHighlight = async (color: string) => {
    if (!pendingAnchor) return;
    try {
      await createHighlight({
        bookId: bookSlug,
        sectionId: sectionSlug,
        pageId: pendingAnchor.pageId,
        pageIdRef: pendingAnchor.pageId,
        quote: pendingAnchor.quote,
        startOffset: pendingAnchor.startOffset,
        endOffset: pendingAnchor.endOffset,
        beforeContext: pendingAnchor.beforeContext,
        afterContext: pendingAnchor.afterContext,
        color,
      });
      window.getSelection()?.removeAllRanges();
      setPendingAnchor(null);
      setSelectionPos(null);
      notifyHighlightsChanged();
    } catch (e) {
      console.error("Failed to create highlight:", e);
    }
  };

  const handleChangeColor = async (color: string) => {
    if (!editingHighlight) return;
    try {
      await updateHighlight(editingHighlight.id, { color });
      setEditingHighlight(null);
      setEditPos(null);
      notifyHighlightsChanged();
    } catch (e) {
      console.error("Failed to update highlight color:", e);
    }
  };

  const handleDelete = async () => {
    if (!editingHighlight) return;
    try {
      await deleteHighlight(editingHighlight.id);
      setEditingHighlight(null);
      setEditPos(null);
      notifyHighlightsChanged();
    } catch (e) {
      console.error("Failed to delete highlight:", e);
    }
  };

  if (pendingAnchor && selectionPos) {
    return (
      <div
        ref={popoverRef}
        role="toolbar"
        aria-label="انتخاب رنگ هایلایت"
        className="fixed z-popover -translate-x-1/2 flex items-center gap-2 px-3.5 py-2 rounded-full bg-surface border border-divider shadow-xl animate-scale-in"
        style={{ top: selectionPos.top, left: selectionPos.left }}
      >
        <span className="text-xs font-medium text-secondary pl-1">هایلایت:</span>
        {HIGHLIGHT_COLORS.map((c) => (
          <button
            key={c.hex}
            type="button"
            onClick={() => handleCreateHighlight(c.hex)}
            aria-label={`هایلایت ${c.label}`}
            title={c.label}
            className="w-6.5 h-6.5 rounded-full border border-divider-strong hover:scale-115 active:scale-95 transition-transform focus-ring cursor-pointer"
            style={{ backgroundColor: c.hex }}
          />
        ))}
      </div>
    );
  }

  if (editingHighlight && editPos) {
    return (
      <div
        ref={popoverRef}
        role="toolbar"
        aria-label="ویرایش یا حذف هایلایت"
        className="fixed z-popover -translate-x-1/2 flex items-center gap-2 px-3.5 py-2 rounded-full bg-surface border border-divider shadow-xl animate-scale-in"
        style={{ top: editPos.top, left: editPos.left }}
      >
        {HIGHLIGHT_COLORS.map((c) => (
          <button
            key={c.hex}
            type="button"
            onClick={() => handleChangeColor(c.hex)}
            aria-label={`تغییر رنگ به ${c.label}`}
            title={c.label}
            className={`w-6.5 h-6.5 rounded-full border transition-transform hover:scale-115 active:scale-95 focus-ring cursor-pointer ${
              editingHighlight.color === c.hex ? "ring-2 ring-accent ring-offset-1 border-accent" : "border-divider-strong"
            }`}
            style={{ backgroundColor: c.hex }}
          />
        ))}
        <div className="w-px h-4 bg-divider mx-0.5" />
        <button
          type="button"
          onClick={handleDelete}
          aria-label="حذف هایلایت"
          title="حذف هایلایت"
          className="p-1.5 rounded-full text-error hover:bg-error-bg transition-fast focus-ring cursor-pointer"
        >
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>
    );
  }

  return null;
}
