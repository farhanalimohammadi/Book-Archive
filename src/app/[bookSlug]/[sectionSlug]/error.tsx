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
    <main className="flex-1 container py-8 md:py-12">
      <div className="not-found" role="alert">
        <h1>خطا در بارگذاری بخش</h1>
        <p>متأسفانه در بارگذاری این بخش کتاب خطایی رخ داده است.</p>
        <div className="flex flex-wrap justify-center gap-4">
          <button
            onClick={reset}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            تلاش مجدد
          </button>
          <Link
            href="/"
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            بازگشت به کتابخانه
          </Link>
        </div>
      </div>
    </main>
  );
}