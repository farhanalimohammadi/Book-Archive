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
    <main className="flex-1 container py-8 md:py-12">
      <header className="mb-8 md:mb-12">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold mb-2">کتابخانه</h1>
            <p className="text-lg text-secondary">
              کتاب‌های موجود را مشاهده کنید. برای باز کردن یک کتاب روی آن کلیک کنید.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
            <div className="w-full md:w-72">
              <SearchInput
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="جستجو بر اساس عنوان یا نویسنده..."
              />
            </div>
            <button
              type="button"
              onClick={() => setContentSearchOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-surface border border-divider hover:border-accent/50 hover:bg-surface-hover text-sm font-medium text-primary transition-fast focus-ring whitespace-nowrap"
            >
              <svg className="h-4 w-4 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <span>جستجو در متن</span>
            </button>
            <ThemeToggle />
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
        <h2 id="books-heading" className="sr-only">
          لیست کتاب‌ها
        </h2>
        {filteredBooks.length > 0 ? (
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" role="list">
            {filteredBooks.map((book) => (
              <li key={book.id}>
                <BookCard book={book} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="text-center py-12 text-secondary">
            {searchQuery ? (
              <>
                <svg className="mx-auto h-16 w-16 text-tertiary mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-lg">کتابی با جستجوی «{searchQuery}» یافت نشد.</p>
                <button
                  onClick={() => setSearchQuery("")}
                  className="mt-4 text-accent hover:underline font-medium"
                >
                  پاک کردن جستجو
                </button>
              </>
            ) : (
              <>
                <svg className="mx-auto h-16 w-16 text-tertiary mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253v-13Z" />
                </svg>
                <p className="text-lg">کتابی یافت نشد.</p>
              </>
            )}
          </div>
        )}
      </section>
    </main>
  );
}