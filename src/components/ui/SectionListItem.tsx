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
      <li className={`section-list-item flex items-center justify-between gap-4 p-2 opacity-50 ${className}`}>
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <span className="font-medium text-lg text-tertiary truncate">{section.title}</span>
          <StatusBadge status={section.status} size="sm" />
        </div>
        {progress > 0 && (
          <div className="w-32 flex-shrink-0">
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
        className="flex items-center justify-between gap-4 p-2 hover:bg-surface-hover rounded-lg transition-fast focus-ring"
        aria-label={`خواندن ${section.title}`}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <span className="font-medium text-lg text-primary truncate">{section.title}</span>
          <span className="text-tertiary text-sm whitespace-nowrap">{kindLabels[section.kind] || section.kind}</span>
          <StatusBadge status={section.status} size="sm" />
        </div>
        <div className="flex items-center gap-4">
          {progress > 0 && (
            <div className="w-32 flex-shrink-0">
              <ProgressBar value={progress} size="sm" showLabel />
            </div>
          )}
          <svg
            className="h-5 w-5 text-tertiary flex-shrink-0"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
          </svg>
        </div>
      </Link>
    </li>
  );
}