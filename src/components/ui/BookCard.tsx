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

  return (
    <Link
      href={`/${encodeURIComponent(book.slug)}`}
      className={`book-link card group no-underline transition-all duration-normal hover:-translate-y-1 hover:shadow-md hover:border-accent/40 ${
        isCompact ? "flex items-center gap-4 p-4" : "flex flex-col"
      } ${className}`}
      aria-label={`مشاهده کتاب ${book.title} از ${book.authors.join("، ")}`}
    >
      <div className={`relative flex-shrink-0 overflow-hidden rounded-lg ring-1 ring-divider/60 ${isCompact ? "w-20 h-28" : "w-full aspect-[3/4] mb-4"}`}>
        {book.cover ? (
          <Image
            src={book.cover}
            alt=""
            fill
            className="rounded-lg object-cover"
            sizes={isCompact ? "80px" : "(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"}
          />
        ) : (
          <div className="w-full h-full rounded-lg bg-divider flex items-center justify-center">
            <svg className="h-12 w-12 text-tertiary" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253v-13Z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0Z" />
            </svg>
          </div>
        )}
        {progress !== undefined && progress > 0 && !isCompact && (
          <div className="absolute bottom-2 left-2 right-2">
            <ProgressBar value={progress} size="sm" showLabel />
          </div>
        )}
      </div>

      <div className={`flex-1 min-w-0 ${isCompact ? "" : "flex flex-col"}`}>
        <h3 className={`font-semibold text-primary truncate ${isCompact ? "text-lg" : "text-xl mb-2"}`}>
          {book.title}
        </h3>
        <p className="text-secondary text-sm mb-2">
          نویسنده: <span className="font-medium text-primary">{book.authors.join("، ")}</span>
        </p>
        {book.translator && (
          <p className="text-tertiary text-sm mb-2">
            مترجم: <span className="font-medium">{book.translator}</span>
          </p>
        )}
        <p className={`text-secondary line-clamp-2 ${isCompact ? "text-sm" : "text-base flex-1"}`}>
          {book.description}
        </p>
        {!isCompact && (
          <div className="mt-4 pt-3 border-t border-divider/60 flex items-center justify-between text-xs text-tertiary">
            <span>{book.sections.length} بخش</span>
            <span className="text-accent font-medium group-hover:underline">مطالعه کتاب ←</span>
          </div>
        )}
        {progress !== undefined && progress > 0 && isCompact && (
          <ProgressRing value={progress} size={40} strokeWidth={3} showLabel />
        )}
      </div>
    </Link>
  );
}