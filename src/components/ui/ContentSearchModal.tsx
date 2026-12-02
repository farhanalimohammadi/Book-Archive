"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { searchContent } from "@/lib/search";
import { sectionAnchorUrl } from "@/lib/books";

interface ContentSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  bookSlug?: string;
  bookTitle?: string;
}

export function ContentSearchModal({
  isOpen,
  onClose,
  bookSlug,
  bookTitle,
}: ContentSearchModalProps) {
  if (!isOpen) return null;
  return (
    <ContentSearchModalInner
      onClose={onClose}
      bookSlug={bookSlug}
      bookTitle={bookTitle}
    />
  );
}

function ContentSearchModalInner({
  onClose,
  bookSlug,
  bookTitle,
}: Omit<ContentSearchModalProps, "isOpen">) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<"book" | "all">(bookSlug ? "book" : "all");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => inputRef.current?.focus(), 50);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  const results = useMemo(() => {
    return searchContent(query, {
      bookSlug: scope === "book" ? bookSlug : undefined,
      limit: 30,
    });
  }, [query, scope, bookSlug]);

  const handleSelectResult = (targetBookSlug: string, targetSectionSlug: string, pageId: string) => {
    onClose();
    router.push(sectionAnchorUrl(targetBookSlug, targetSectionSlug, pageId));
  };

  return (
    <div
      className="fixed inset-0 z-modal flex items-start justify-center p-4 pt-16 sm:pt-24 bg-overlay animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="جستجو در متن کتاب‌ها"
    >
      <div
        className="bg-surface border border-divider rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[75vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Header */}
        <div className="flex items-center gap-3 p-4 border-b border-divider">
          <svg className="h-5 w-5 text-tertiary flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              scope === "book" && bookTitle
                ? `جستجو در متن «${bookTitle}»...`
                : "جستجو در متن همهٔ کتاب‌ها..."
            }
            className="flex-1 bg-transparent text-primary placeholder:text-tertiary focus:outline-none text-base"
          />
          {bookSlug && (
            <div className="inline-flex rounded-lg bg-surface-hover p-0.5 border border-divider flex-shrink-0">
              <button
                type="button"
                onClick={() => setScope("book")}
                className={`px-2.5 py-1 text-xs rounded-md transition-fast ${
                  scope === "book" ? "bg-surface text-primary font-medium shadow-xs" : "text-secondary"
                }`}
              >
                این کتاب
              </button>
              <button
                type="button"
                onClick={() => setScope("all")}
                className={`px-2.5 py-1 text-xs rounded-md transition-fast ${
                  scope === "all" ? "bg-surface text-primary font-medium shadow-xs" : "text-secondary"
                }`}
              >
                همه
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={onClose}
            className="text-xs text-tertiary hover:text-primary px-2 py-1 rounded border border-divider"
            aria-label="بستن جستجو"
          >
            Esc
          </button>
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto p-3">
          {!query.trim() ? (
            <div className="text-center py-10 text-tertiary text-sm">
              عبارتی را برای جستجو در متن کتاب‌ها وارد کنید.
            </div>
          ) : results.length === 0 ? (
            <div className="text-center py-10 text-secondary text-sm">
              نتیجه‌ای برای «{query}» یافت نشد.
            </div>
          ) : (
            <ul className="space-y-2" role="list">
              {results.map(({ doc, snippet }) => (
                <li key={`${doc.bookSlug}-${doc.sectionSlug}-${doc.pageId}`}>
                  <button
                    type="button"
                    onClick={() => handleSelectResult(doc.bookSlug, doc.sectionSlug, doc.pageId)}
                    className="w-full text-right p-3 rounded-xl bg-surface-hover/70 hover:bg-surface-hover border border-divider/70 hover:border-accent/50 transition-fast focus-ring"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-medium text-sm text-accent truncate">
                        {doc.bookTitle} — {doc.sectionTitle}
                      </span>
                      <span className="text-xs text-tertiary flex-shrink-0">
                        صفحه {doc.sourcePage || doc.pageId}
                      </span>
                    </div>
                    <p className="text-sm text-primary leading-relaxed line-clamp-2">
                      {snippet.before}
                      {snippet.match && (
                        <mark className="bg-accent-light text-accent font-semibold px-0.5 rounded">
                          {snippet.match}
                        </mark>
                      )}
                      {snippet.after}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
