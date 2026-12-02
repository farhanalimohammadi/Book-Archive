import Link from "next/link";

export default function SectionNotFound() {
  return (
    <main className="flex-1 container py-8 md:py-12 flex items-center justify-center min-h-[60vh]">
      <div className="not-found" role="alert">
        <h1>۴۰۴</h1>
        <p>بخش مورد نظر یافت نشد.</p>
        <p className="text-base mt-2 max-w-md mx-auto">
          بخش درخواستی در این کتاب وجود ندارد. لطفاً آدرس را بررسی کنید یا به کتاب بازگردید.
        </p>
        <Link
          href="/"
          className="inline-block mt-6 px-6 py-3 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600"
        >
          بازگشت به کتابخانه
        </Link>
      </div>
    </main>
  );
}