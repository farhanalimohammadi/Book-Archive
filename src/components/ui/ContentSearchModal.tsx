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
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const results = useMemo(() => {
    return searchContent(query, {
      bookSlug: scope === "book" ? bookSlug : undefined,
      limit: 30,
    });
  }, [query, scope, bookSlug]);

  const safeActiveIndex = results.length > 0 ? Math.min(activeIndex, results.length - 1) : 0;

  useEffect(() => {
    const timer = setTimeout(() => inputRef.current?.focus(), 40);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    const el = itemRefs.current[safeActiveIndex];
    el?.scrollIntoView({ block: "nearest" });
  }, [safeActiveIndex]);

  const handleSelectResult = (targetBookSlug: string, targetSectionSlug: string, pageId: string) => {
    onClose();
    router.push(sectionAnchorUrl(targetBookSlug, targetSectionSlug, pageId));
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (results.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const selected = results[safeActiveIndex];
      if (selected) {
        handleSelectResult(
          selected.doc.bookSlug,
          selected.doc.sectionSlug,
          selected.doc.pageId
        );
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-modal flex items-start justify-center p-3 sm:p-4 pt-12 sm:pt-20 bg-overlay backdrop-blur-xs animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="جستجو در متن کتاب‌ها"
    >
      <div
        className="bg-surface border border-divider rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[80vh] animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Header */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 p-3.5 sm:p-4 border-b border-divider">
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <svg className="h-5 w-5 text-accent shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={handleInputKeyDown}
              placeholder={
                scope === "book" && bookTitle
                  ? `جستجو در متن «${bookTitle}»...`
                  : "جستجو در متن همهٔ کتاب‌ها..."
              }
              className="flex-1 min-w-0 bg-transparent text-primary placeholder:text-tertiary focus:outline-none text-sm sm:text-base"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {bookSlug && (
              <div className="inline-flex rounded-xl bg-surface-hover p-0.5 border border-divider">
                <button
                  type="button"
                  onClick={() => {
                    setScope("book");
                    setActiveIndex(0);
                  }}
                  className={`px-2.5 py-1 text-xs rounded-lg transition-fast cursor-pointer ${
                    scope === "book" ? "bg-surface text-primary font-semibold shadow-xs" : "text-secondary"
                  }`}
                >
                  این کتاب
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setScope("all");
                    setActiveIndex(0);
                  }}
                  className={`px-2.5 py-1 text-xs rounded-lg transition-fast cursor-pointer ${
                    scope === "all" ? "bg-surface text-primary font-semibold shadow-xs" : "text-secondary"
                  }`}
                >
                  همه
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={onClose}
              className="text-xs font-mono text-tertiary hover:text-primary px-2 py-1 rounded-lg border border-divider hover:bg-surface-hover transition-fast cursor-pointer"
              aria-label="بستن جستجو"
            >
              Esc
            </button>
          </div>
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto p-3">
          {!query.trim() ? (
            <div className="text-center py-12 text-tertiary text-sm space-y-1.5">
              <p className="text-secondary font-medium">عبارتی را برای جست‌وجو در متن کتاب‌ها وارد کنید.</p>
              <p className="text-xs">با کلیدهای ↑ ↓ و Enter می‌توانید سریع به نتیجهٔ دلخواه بروید.</p>
            </div>
          ) : results.length === 0 ? (
            <div className="text-center py-12 text-secondary text-sm">
              نتیجه‌ای برای «{query}» یافت نشد.
            </div>
          ) : (
            <>
              <div className="px-2 pb-2 text-xs text-tertiary flex items-center justify-between">
                <span>{results.length} نتیجه یافت شد</span>
                <span className="hidden sm:inline">انتخاب با ↑ ↓ و بازکردن با Enter</span>
              </div>
              <ul className="space-y-2" role="list">
                {results.map(({ doc, snippet }, idx) => {
                  const isActive = idx === safeActiveIndex;
                  return (
                    <li key={`${doc.bookSlug}-${doc.sectionSlug}-${doc.pageId}`}>
                      <button
                        ref={(el) => {
                          itemRefs.current[idx] = el;
                        }}
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => handleSelectResult(doc.bookSlug, doc.sectionSlug, doc.pageId)}
                        className={`w-full text-right p-3.5 rounded-xl border transition-fast focus-ring cursor-pointer ${
                          isActive
                            ? "bg-accent-light/55 border-accent/60 shadow-xs"
                            : "bg-surface-hover/60 hover:bg-surface-hover border-divider/70"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-semibold text-xs sm:text-sm text-accent truncate">
                            {doc.bookTitle} — {doc.sectionTitle}
                          </span>
                          <span className="text-xs text-tertiary shrink-0 font-mono">
                            صفحه {doc.sourcePage || doc.pageId}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-primary leading-relaxed line-clamp-2">
                          {snippet.before}
                          {snippet.match && (
                            <mark className="bg-accent-light text-accent font-bold px-1 rounded">
                              {snippet.match}
                            </mark>
                          )}
                          {snippet.after}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
