"use client";

import { InputHTMLAttributes, forwardRef } from "react";
import { IconButton } from "./IconButton";

export interface SearchInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange"> {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  debounceMs?: number;
}

export function SearchInput({
  className = "",
  value,
  onChange,
  placeholder = "جستجو در کتاب‌ها...",
  debounceMs = 200,
  ...props
}: SearchInputProps) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.value);
  };

  return (
    <div className="relative" dir="ltr">
      <svg
        className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-tertiary"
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
        className={`input pl-10 pr-4 ${className}`}
        value={value}
        onChange={handleChange}
        placeholder={placeholder}
        autoComplete="off"
        {...props}
      />
      {value && (
        <IconButton
          className="absolute right-2 top-1/2 -translate-y-1/2"
          label="پاک کردن جستجو"
          size="sm"
          onClick={() => onChange("")}
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </IconButton>
      )}
    </div>
  );
}