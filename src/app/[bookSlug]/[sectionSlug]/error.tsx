"use client";

import { useEffect } from "react";
import Link from "next/link";

interface Props {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function SectionError({ error, reset }: Props) {
  useEffect(() => {
    console.error("Section page error:", error);
  }, [error]);

  return (
    <main className="flex-1 container py-12 md:py-20 flex items-center justify-center min-h-[65vh]">
      <div className="not-found card p-8 sm:p-12 max-w-lg w-full animate-scale-in" role="alert">
        <div className="mx-auto mb-4 w-14 h-14 rounded-2xl bg-error-bg text-error flex items-center justify-center">
          <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-primary mb-3">خطا در بارگذاری بخش</h1>
        <p className="text-base text-secondary mb-8 leading-relaxed">
          متأسفانه در بارگذاری این بخش کتاب خطایی رخ داده است.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" onClick={reset} className="btn btn-primary">
            تلاش مجدد
          </button>
          <Link href="/" className="btn btn-secondary no-underline">
            بازگشت به کتابخانه
          </Link>
        </div>
      </div>
    </main>
  );
}
