"use client";

import Link from "next/link";
import Image from "next/image";
import { BookManifest } from "@/lib/books";
import { ProgressRing } from "./ProgressRing";
import { ProgressBar } from "./ProgressBar";

interface BookCardProps {
  book: BookManifest;
  variant?: "default" | "compact";
  progress?: number;
  className?: string;
}

export function BookCard({ book, variant = "default", progress, className = "" }: BookCardProps) {
  const isCompact = variant === "compact";
  const readableCount = book.sections.filter((s) => s.status !== "planned").length;

  return (
    <Link
      href={`/${encodeURIComponent(book.slug)}`}
      className={`book-link card group no-underline ${
        isCompact ? "flex items-center gap-4 p-4" : "flex flex-col h-full"
      } ${className}`}
      aria-label={`مشاهده کتاب ${book.title} از ${book.authors.join("، ")}`}
    >
      <div
        className={`relative shrink-0 overflow-hidden rounded-xl bg-surface-hover ring-1 ring-divider/80 shadow-sm ${
          isCompact ? "w-20 h-28" : "w-full aspect-[3/4] mb-5"
        }`}
      >
        {book.cover ? (
          <Image
            src={book.cover}
            alt=""
            fill
            className="object-cover transition-transform duration-slow ease-out group-hover:scale-[1.03]"
            sizes={isCompact ? "80px" : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-surface-active/60">
            <svg className="h-12 w-12 text-tertiary" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253v-13Z" />
            </svg>
          </div>
        )}
        {/* Subtle book spine shadow in RTL (right edge) */}
        <div
          className="pointer-events-none absolute inset-y-0 right-0 w-3 bg-gradient-to-l from-black/20 to-transparent"
          aria-hidden="true"
        />
        {progress !== undefined && progress > 0 && !isCompact && (
          <div className="absolute bottom-2.5 inset-x-2.5 rounded-lg bg-surface/90 backdrop-blur-sm px-2.5 py-1.5 border border-divider/70 shadow-xs">
            <ProgressBar value={progress} size="sm" showLabel />
          </div>
        )}
      </div>

      <div className={`flex-1 min-w-0 ${isCompact ? "" : "flex flex-col"}`}>
        <h3
          className={`font-bold text-primary group-hover:text-accent transition-fast ${
            isCompact ? "text-base sm:text-lg truncate" : "text-lg sm:text-xl leading-snug mb-2 line-clamp-2"
          }`}
        >
          {book.title}
        </h3>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-secondary mb-2.5">
          <span>
            نویسنده: <span className="font-medium text-primary">{book.authors.join("، ")}</span>
          </span>
          {book.translator && (
            <span>
              مترجم: <span className="font-medium text-primary">{book.translator}</span>
            </span>
          )}
        </div>

        {book.description && (
          <p className={`text-secondary leading-relaxed line-clamp-2 ${isCompact ? "text-xs sm:text-sm" : "text-sm flex-1"}`}>
            {book.description}
          </p>
        )}

        {!isCompact && (
          <div className="mt-4 pt-3.5 border-t border-divider/70 flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 text-secondary font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-accent/70" aria-hidden="true" />
              {readableCount} بخش آمادهٔ مطالعه
            </span>
            <span className="inline-flex items-center gap-1 text-accent font-semibold">
              <span>ورود به کتاب</span>
              <svg
                className="h-4 w-4 transition-transform duration-fast group-hover:-translate-x-1"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </span>
          </div>
        )}

        {progress !== undefined && progress > 0 && isCompact && (
          <ProgressRing value={progress} size={40} strokeWidth={3} showLabel />
        )}
      </div>
    </Link>
  );
}
