"use client";

import { useState, useMemo, useEffect } from "react";
import { BOOKS } from "@/lib/books";
import { BookCard } from "@/components/ui/BookCard";
import { SearchInput } from "@/components/ui/SearchInput";
import { ContinueReading } from "@/components/ui/ContinueReading";
import { ContentSearchModal } from "@/components/ui/ContentSearchModal";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export default function LibraryPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [contentSearchOpen, setContentSearchOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setContentSearchOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const filteredBooks = useMemo(() => {
    if (!searchQuery.trim()) return BOOKS;
    const query = searchQuery.trim().toLowerCase();
    return BOOKS.filter(
      (book) =>
        book.title.toLowerCase().includes(query) ||
        book.authors.some((a) => a.toLowerCase().includes(query))
    );
  }, [searchQuery]);

  return (
    <main className="flex-1 container py-6 sm:py-10 md:py-12">
      <header className="mb-8 md:mb-10 pb-6 md:pb-8 border-b border-divider/70">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2.5">
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-accent-light text-accent border border-accent/20 shadow-xs">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253v-13zm0 0C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </span>
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight">کتابخانه</h1>
                <span className="badge bg-surface border border-divider text-secondary font-mono">
                  {BOOKS.length} کتاب
                </span>
              </div>
              <div className="lg:hidden">
                <ThemeToggle />
              </div>
            </div>
            <p className="text-sm sm:text-base text-secondary max-w-xl leading-relaxed">
              مجموعهٔ کتاب‌های آمادهٔ مطالعه؛ برای ورود به هر کتاب و شروع خواندن روی آن کلیک کنید.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
            <div className="w-full sm:w-64 lg:w-72">
              <SearchInput
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="فیلتر بر اساس عنوان یا نویسنده..."
              />
            </div>
            <button
              type="button"
              onClick={() => setContentSearchOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-surface border border-divider hover:border-accent/50 hover:bg-surface-hover text-sm font-medium text-primary transition-fast focus-ring whitespace-nowrap shadow-xs"
            >
              <svg className="h-4 w-4 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <span>جستجو در متن</span>
              <kbd className="text-[11px] text-tertiary font-mono px-1.5 py-0.5 rounded-md bg-surface-hover border border-divider hidden xl:inline">
                Ctrl+K
              </kbd>
            </button>
            <div className="hidden lg:block">
              <ThemeToggle />
            </div>
          </div>
        </div>
      </header>

      <ContentSearchModal
        isOpen={contentSearchOpen}
        onClose={() => setContentSearchOpen(false)}
      />

      {/* Continue Reading Section */}
      <ContinueReading books={BOOKS} />

      {/* Book Grid */}
      <section aria-labelledby="books-heading">
        <div className="flex items-center justify-between mb-4">
          <h2 id="books-heading" className="text-lg sm:text-xl font-semibold text-primary">
            قفسهٔ کتاب‌ها
          </h2>
          {searchQuery.trim() && (
            <span className="text-xs text-secondary">
              {filteredBooks.length} نتیجه
            </span>
          )}
        </div>

        {filteredBooks.length > 0 ? (
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6" role="list">
            {filteredBooks.map((book) => (
              <li key={book.id} className="h-full">
                <BookCard book={book} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="card text-center py-14 px-6 text-secondary animate-fade-in">
            {searchQuery ? (
              <>
                <svg className="mx-auto h-14 w-14 text-tertiary mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-base sm:text-lg font-medium text-primary mb-1">
                  کتابی با عبارت «{searchQuery}» یافت نشد.
                </p>
                <p className="text-sm text-secondary mb-5">
                  عبارت دیگری را امتحان کنید یا در متن کتاب‌ها جست‌وجو کنید.
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="btn btn-secondary btn-sm"
                  >
                    پاک کردن فیلتر
                  </button>
                  <button
                    type="button"
                    onClick={() => setContentSearchOpen(true)}
                    className="btn btn-primary btn-sm"
                  >
                    جستجو در متن کتاب‌ها
                  </button>
                </div>
              </>
            ) : (
              <>
                <svg className="mx-auto h-14 w-14 text-tertiary mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253v-13Z" />
                </svg>
                <p className="text-base sm:text-lg">کتابی در کتابخانه ثبت نشده است.</p>
              </>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
