"use client";

import { InputHTMLAttributes } from "react";
import { IconButton } from "./IconButton";

export interface SearchInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange"> {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function SearchInput({
  className = "",
  value,
  onChange,
  placeholder = "جستجو در کتاب‌ها...",
  ...props
}: SearchInputProps) {
  return (
    <div className="relative" dir="rtl">
      <svg
        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-tertiary"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
        />
      </svg>
      <input
        type="search"
        className={`input pr-10 ${value ? "pl-10" : "pl-4"} py-2.5 text-right ${className}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        {...props}
      />
      {value && (
        <IconButton
          type="button"
          className="absolute left-1.5 top-1/2 -translate-y-1/2 text-tertiary hover:text-primary"
          label="پاک کردن جستجو"
          size="sm"
          onClick={() => onChange("")}
        >
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </IconButton>
      )}
    </div>
  );
}
