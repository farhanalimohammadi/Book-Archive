"use client";

import Link from "next/link";
import Image from "next/image";
import { sectionAnchorUrl } from "@/lib/books";
import { ProgressRing } from "./ProgressRing";
import { useContinueReading, BookManifestClient } from "@/lib/hooks/useReadingProgress";

interface ContinueReadingProps {
  books: readonly BookManifestClient[];
  bookSlug?: string;
}

export function ContinueReading({ books, bookSlug }: ContinueReadingProps) {
  const continueReading = useContinueReading(books, bookSlug);

  if (!continueReading) return null;

  const book = books.find((b) => b.slug === continueReading.bookId);
  if (!book) return null;

  const href = sectionAnchorUrl(book.slug, continueReading.sectionId, continueReading.pageId);

  return (
    <section className="mb-8 md:mb-10 animate-slide-up" aria-labelledby="continue-reading-heading">
      <div className="flex items-center gap-2 mb-3">
        <span className="w-2 h-2 rounded-full bg-accent" aria-hidden="true" />
        <h2 id="continue-reading-heading" className="text-base sm:text-lg font-semibold text-primary">
          ادامهٔ مطالعه
        </h2>
      </div>
      <Link
        href={href}
        className="flex items-center gap-3.5 sm:gap-5 p-3.5 sm:p-5 rounded-2xl bg-surface border border-accent/35 hover:border-accent shadow-sm hover:shadow-md transition-all duration-normal focus-ring no-underline group"
        aria-label={`ادامهٔ مطالعه ${book.title} — ${continueReading.sectionTitle}`}
      >
        <div className="relative w-12 h-16 sm:w-14 sm:h-20 shrink-0 rounded-lg overflow-hidden bg-surface-hover ring-1 ring-divider shadow-xs">
          {book.cover ? (
            <Image
              src={book.cover}
              alt=""
              fill
              className="object-cover"
              sizes="56px"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-tertiary">
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253v-13Z" />
              </svg>
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          {!bookSlug && (
            <p className="text-xs text-secondary truncate mb-0.5">{book.title}</p>
          )}
          <p className="font-bold text-base sm:text-lg text-primary truncate group-hover:text-accent transition-fast">
            {continueReading.sectionTitle}
          </p>
          <p className="text-xs sm:text-sm text-accent font-medium mt-1 inline-flex items-center gap-1.5">
            <span>ادامه از آخرین صفحه</span>
            <svg
              className="h-4 w-4 transition-transform duration-fast group-hover:-translate-x-1"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </p>
        </div>

        <div className="shrink-0">
          <ProgressRing value={continueReading.progress} size={48} strokeWidth={4} showLabel />
        </div>
      </Link>
    </section>
  );
}
