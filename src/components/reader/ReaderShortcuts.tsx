"use client";

import { useEffect, useState } from "react";
import { usePageContext } from "./PageObserver";
import { useStudyDrawer } from "@/lib/studyDrawerContext";
import { useTheme } from "@/lib/theme";

const SHORTCUTS = [
  { keys: ["J"], label: "صفحهٔ بعدی" },
  { keys: ["K"], label: "صفحهٔ قبلی" },
  { keys: ["Ctrl+K", "/"], label: "جستجو در متن" },
  { keys: ["D"], label: "باز/بستن پانل مطالعه" },
  { keys: ["T"], label: "تغییر تم روشن/تاریک" },
  { keys: ["?"], label: "نمایش/بستن این راهنما" },
];

export function ReaderShortcuts() {
  const { pages, activePageIndex } = usePageContext();
  const { toggle: toggleStudyDrawer } = useStudyDrawer();
  const { toggleTheme } = useTheme();
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;
      if (isTyping) return;

      if (e.key === "Escape" && helpOpen) {
        setHelpOpen(false);
        return;
      }

      const key = e.key.toLowerCase();

      if (key === "j") {
        const nextIdx = Math.min(pages.length - 1, (activePageIndex >= 0 ? activePageIndex : 0) + 1);
        const nextPage = pages[nextIdx];
        if (nextPage) {
          document.querySelector(`[data-page-id="${nextPage.id}"]`)?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }
      } else if (key === "k") {
        const prevIdx = Math.max(0, (activePageIndex >= 0 ? activePageIndex : 0) - 1);
        const prevPage = pages[prevIdx];
        if (prevPage) {
          document.querySelector(`[data-page-id="${prevPage.id}"]`)?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }
      } else if (key === "d") {
        e.preventDefault();
        toggleStudyDrawer();
      } else if (key === "t") {
        e.preventDefault();
        toggleTheme();
      } else if (e.key === "?") {
        e.preventDefault();
        setHelpOpen((prev) => !prev);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [pages, activePageIndex, toggleStudyDrawer, toggleTheme, helpOpen]);

  if (!helpOpen) return null;

  return (
    <div
      className="fixed inset-0 z-modal flex items-center justify-center p-4 bg-overlay animate-fade-in"
      onClick={() => setHelpOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="میان‌برهای صفحه‌کلید"
    >
      <div
        className="bg-surface border border-divider rounded-2xl shadow-xl w-full max-w-sm p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-divider">
          <h3 className="text-lg font-semibold text-primary">میان‌برهای صفحه‌کلید</h3>
          <button
            type="button"
            onClick={() => setHelpOpen(false)}
            className="text-xs text-tertiary hover:text-primary px-2 py-1 rounded border border-divider"
          >
            Esc
          </button>
        </div>
        <ul className="space-y-2.5">
          {SHORTCUTS.map((s) => (
            <li key={s.label} className="flex items-center justify-between text-sm">
              <span className="text-secondary">{s.label}</span>
              <div className="flex items-center gap-1">
                {s.keys.map((k) => (
                  <kbd
                    key={k}
                    className="px-2 py-0.5 text-xs font-mono bg-surface-hover border border-divider rounded text-primary"
                  >
                    {k}
                  </kbd>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
