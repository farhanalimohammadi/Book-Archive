"use client";

import React from "react";

export interface BookPageProps {
  id: string;
  sourcePage: string;
  children: React.ReactNode;
}

export function BookPage({ id, sourcePage, children }: BookPageProps) {
  return (
    <section
      id={`page-${id}`}
      data-page-id={id}
      data-source-page={sourcePage}
      className="section-page prose max-w-none"
      aria-labelledby={`page-${id}-label`}
    >
      <div className="flex items-center gap-3 mb-6" aria-hidden="true">
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-surface-hover text-secondary border border-divider/70">
          صفحه {sourcePage}
        </span>
        <div className="flex-1 h-px bg-divider/60" />
      </div>
      <h2 id={`page-${id}-label`} className="sr-only">
        صفحه {sourcePage}
      </h2>
      <div className="prose-content">{children}</div>
    </section>
  );
}
