"use client";

import { useEffect, useState } from "react";
import { ContentSearchModal } from "./ContentSearchModal";

interface BookSearchButtonProps {
  bookSlug: string;
  bookTitle: string;
}

export function BookSearchButton({ bookSlug, bookTitle }: BookSearchButtonProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-surface border border-divider hover:border-accent/50 hover:bg-surface-hover text-sm font-medium text-primary transition-fast focus-ring shadow-xs"
      >
        <svg className="h-4 w-4 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <span>جستجو در متن این کتاب</span>
        <kbd className="text-[11px] text-tertiary font-mono px-1.5 py-0.5 rounded-md bg-surface-hover border border-divider hidden sm:inline">
          Ctrl+K
        </kbd>
      </button>

      <ContentSearchModal
        isOpen={open}
        onClose={() => setOpen(false)}
        bookSlug={bookSlug}
        bookTitle={bookTitle}
      />
    </>
  );
}
