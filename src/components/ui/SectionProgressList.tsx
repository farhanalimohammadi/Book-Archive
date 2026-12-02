"use client";

import { useEffect, useState } from "react";
import { SectionListItem } from "./SectionListItem";
import {
  PROGRESS_CHANGED_EVENT,
  SectionClient,
  useReadingProgress,
} from "@/lib/hooks/useReadingProgress";

interface SectionProgressListProps {
  sections: SectionClient[];
  bookSlug: string;
}

export function SectionProgressList({ sections, bookSlug }: SectionProgressListProps) {
  const { getBookProgress } = useReadingProgress(bookSlug);
  const [progressMap, setProgressMap] = useState<Record<string, number>>({});

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const items = await getBookProgress(bookSlug);
        if (cancelled) return;
        const map: Record<string, number> = {};
        for (const item of items) {
          map[item.sectionId] = Math.round(item.percent);
        }
        setProgressMap(map);
      } catch (e) {
        console.warn("Failed to load section progress:", e);
      }
    };

    load();
    window.addEventListener(PROGRESS_CHANGED_EVENT, load);
    return () => {
      cancelled = true;
      window.removeEventListener(PROGRESS_CHANGED_EVENT, load);
    };
  }, [bookSlug, getBookProgress]);

  return (
    <ul className="section-list divide-y divide-divider/70" role="list">
      {sections.map((section) => (
        <SectionListItem
          key={section.id}
          section={section}
          bookSlug={bookSlug}
          progress={progressMap[section.slug] ?? 0}
          disabled={section.status === "planned"}
        />
      ))}
    </ul>
  );
}
