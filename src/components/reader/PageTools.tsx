"use client";

import { IconButton } from "@/components/ui/IconButton";

interface PageToolsProps {
  onCopyLink?: () => void;
  onThemeToggle?: () => void;
  theme?: "light" | "dark";
}

export function PageTools({ onCopyLink, onThemeToggle, theme = "light" }: PageToolsProps) {
  return (
    <div className="flex items-center gap-1" role="group" aria-label="ابزارهای صفحه">
      <IconButton
        label="کپی لینک صفحه"
        onClick={onCopyLink}
        className="text-secondary hover:text-primary"
      >
        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
        </svg>
      </IconButton>

      <IconButton
        label={`تغییر تم به ${theme === "light" ? "حالت تاریک" : "حالت روشن"}`}
        onClick={onThemeToggle}
        className="text-secondary hover:text-primary"
      >
        {theme === "light" ? (
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
          </svg>
        ) : (
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
          </svg>
        )}
      </IconButton>
    </div>
  );
}