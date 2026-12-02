"use client";

import { useTheme } from "@/lib/theme";
import { IconButton } from "./IconButton";

interface ThemeToggleProps {
  className?: string;
}

export function ThemeToggle({ className = "" }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const isLight = theme === "light";

  return (
    <IconButton
      label={`تغییر تم به ${isLight ? "حالت تاریک" : "حالت روشن"}`}
      title={isLight ? "حالت تاریک" : "حالت روشن"}
      onClick={toggleTheme}
      className={`text-secondary hover:text-primary hover:border-accent/40 bg-surface border border-divider rounded-xl shadow-xs ${className}`}
    >
      {isLight ? (
        <svg className="h-5 w-5 transition-transform duration-normal" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
        </svg>
      ) : (
        <svg className="h-5 w-5 transition-transform duration-normal text-warning" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
      )}
    </IconButton>
  );
}
