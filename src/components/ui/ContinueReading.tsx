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
    <section className="mb-8 md:mb-10" aria-labelledby="continue-reading-heading">
      <h2 id="continue-reading-heading" className="text-xl font-semibold text-primary mb-3">
        ادامهٔ مطالعه
      </h2>
      <Link
        href={href}
        className="flex items-center gap-4 p-4 rounded-xl bg-accent-light/70 border border-accent/30 hover:border-accent hover:bg-accent-light transition-fast focus-ring no-underline group"
        aria-label={`ادامهٔ مطالعه ${book.title} — ${continueReading.sectionTitle}`}
      >
        <div className="relative w-14 h-20 flex-shrink-0 rounded-lg overflow-hidden bg-divider">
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
              <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253v-13Z" />
              </svg>
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          {!bookSlug && (
            <p className="text-xs text-secondary truncate mb-0.5">{book.title}</p>
          )}
          <p className="font-semibold text-lg text-primary truncate">
            {continueReading.sectionTitle}
          </p>
          <p className="text-sm text-accent font-medium mt-1 inline-flex items-center gap-1">
            <span>ادامه از آخرین صفحه</span>
            <svg className="h-4 w-4 transition-transform group-hover:-translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </p>
        </div>

        <div className="flex-shrink-0">
          <ProgressRing value={continueReading.progress} size={46} strokeWidth={4} showLabel />
        </div>
      </Link>
    </section>
  );
}
