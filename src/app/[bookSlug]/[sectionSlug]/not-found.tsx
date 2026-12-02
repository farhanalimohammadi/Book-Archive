import Link from "next/link";

export default function SectionNotFound() {
  return (
    <main className="flex-1 container py-12 md:py-20 flex items-center justify-center min-h-[65vh]">
      <div className="not-found card p-8 sm:p-12 max-w-lg w-full animate-scale-in" role="alert">
        <p className="font-mono text-5xl sm:text-6xl font-bold text-accent mb-3">۴۰۴</p>
        <h1 className="text-2xl sm:text-3xl font-bold text-primary mb-3">بخش مورد نظر یافت نشد</h1>
        <p className="text-base text-secondary mb-8 leading-relaxed">
          بخش درخواستی در این کتاب وجود ندارد یا هنوز منتشر نشده است. می‌توانید به کتابخانه بازگردید.
        </p>
        <Link href="/" className="btn btn-primary btn-lg no-underline">
          بازگشت به کتابخانه
        </Link>
      </div>
    </main>
  );
}
