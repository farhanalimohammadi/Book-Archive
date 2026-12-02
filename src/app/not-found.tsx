import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex-1 container py-8 md:py-12 flex items-center justify-center min-h-[60vh]">
      <div className="not-found" role="alert">
        <h1>۴۰۴</h1>
        <p>صفحه مورد نظر یافت نشد.</p>
        <p className="text-base mt-2 max-w-md mx-auto">
          کتاب یا بخش درخواستی وجود ندارد. لطفاً آدرس را بررسی کنید یا به کتابخانه بازگردید.
        </p>
        <Link
          href="/"
          className="inline-block mt-6 px-6 py-3 bg-accent text-inverse rounded-xl hover:bg-accent-hover transition-fast focus-ring no-underline font-medium shadow-sm"
        >
          بازگشت به کتابخانه
        </Link>
      </div>
    </main>
  );
}