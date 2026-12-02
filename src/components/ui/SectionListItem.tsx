"use client";

import Link from "next/link";
import { SectionClient } from "@/lib/hooks/useReadingProgress";
import { StatusBadge } from "./StatusBadge";
import { ProgressBar } from "./ProgressBar";

interface SectionListItemProps {
  section: SectionClient;
  bookSlug: string;
  progress?: number;
  disabled?: boolean;
  className?: string;
}

const kindLabels: Record<string, string> = {
  preface: "مقدمه",
  chapter: "فصل",
  glossary: "دیکشنری",
};

export function SectionListItem({
  section,
  bookSlug,
  progress = 0,
  disabled = false,
  className = "",
}: SectionListItemProps) {
  const isPlanned = section.status === "planned";
  const href = `/${encodeURIComponent(bookSlug)}/${encodeURIComponent(section.slug)}`;

  if (isPlanned || disabled) {
    return (
      <li className={`section-list-item flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 p-3.5 sm:p-4 opacity-55 ${className}`}>
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span className="font-medium text-base sm:text-lg text-tertiary truncate">{section.title}</span>
          <StatusBadge status={section.status} size="sm" />
        </div>
        {progress > 0 && (
          <div className="w-full sm:w-32 shrink-0">
            <ProgressBar value={progress} size="sm" showLabel />
          </div>
        )}
      </li>
    );
  }

  return (
    <li className={`section-list-item ${className}`}>
      <Link
        href={href}
        className="group flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 sm:p-4 hover:bg-surface-hover rounded-xl transition-fast focus-ring no-underline"
        aria-label={`خواندن ${section.title}`}
      >
        <div className="flex flex-wrap items-center gap-2.5 min-w-0 flex-1">
          <span className="font-semibold text-base sm:text-lg text-primary group-hover:text-accent transition-fast truncate">
            {section.title}
          </span>
          <span className="text-xs px-2 py-0.5 rounded-md bg-surface-hover border border-divider/70 text-secondary whitespace-nowrap">
            {kindLabels[section.kind] || section.kind}
          </span>
          <StatusBadge status={section.status} size="sm" />
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4 shrink-0">
          {progress > 0 && (
            <div className="w-32 sm:w-36 shrink-0">
              <ProgressBar value={progress} size="sm" showLabel />
            </div>
          )}
          <span className="inline-flex items-center gap-1 text-xs font-medium text-accent sm:opacity-75 sm:group-hover:opacity-100 transition-opacity">
            <span className="sm:hidden">مطالعه</span>
            <svg
              className="h-4.5 w-4.5 text-tertiary group-hover:text-accent transition-transform duration-fast group-hover:-translate-x-1"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </span>
        </div>
      </Link>
    </li>
  );
}
