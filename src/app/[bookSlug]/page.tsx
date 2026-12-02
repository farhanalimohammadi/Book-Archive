import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { getBookBySlug, BOOKS, sectionUrl } from "@/lib/books";
import type { Metadata } from "next";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { SectionProgressList } from "@/components/ui/SectionProgressList";
import { ContinueReading } from "@/components/ui/ContinueReading";
import { BookSearchButton } from "@/components/ui/BookSearchButton";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { BookManifestClient } from "@/lib/hooks/useReadingProgress";

interface Props {
  params: Promise<{ bookSlug: string }>;
}

// Create serializable book data for client components
function getSerializableBooks(): BookManifestClient[] {
  return BOOKS.map((book) => ({
    id: book.id,
    slug: book.slug,
    title: book.title,
    authors: book.authors,
    translator: book.translator,
    sourceEdition: book.sourceEdition,
    description: book.description,
    cover: book.cover,
    sections: book.sections.map((section) => ({
      id: section.id,
      slug: section.slug,
      title: section.title,
      kind: section.kind,
      status: section.status,
    })),
  }));
}

export async function generateStaticParams() {
  return BOOKS.map((book) => ({ bookSlug: book.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { bookSlug: encodedBookSlug } = await params;
  const bookSlug = decodeURIComponent(encodedBookSlug);
  const book = getBookBySlug(bookSlug);
  if (!book) return { title: "یافت نشد" };
  return {
    title: book.title,
    description: book.description,
  };
}

export default async function BookPage({ params }: Props) {
  const { bookSlug: encodedBookSlug } = await params;
  const bookSlug = decodeURIComponent(encodedBookSlug);

  const book = getBookBySlug(bookSlug);
  if (!book) {
    notFound();
  }

  const serializableBooks = getSerializableBooks();
  const serializableBook = serializableBooks.find((b) => b.slug === book.slug);
  const firstReadableSection = book.sections.find((s) => s.status !== "planned");
  const readableCount = book.sections.filter((s) => s.status !== "planned").length;
  const breadcrumbItems = [
    { label: "کتابخانه", href: "/" },
    { label: book.title },
  ];

  return (
    <main className="flex-1 container py-6 sm:py-10 md:py-12">
      <div className="flex items-center justify-between gap-4 mb-6 sm:mb-8">
        <Breadcrumb items={breadcrumbItems} />
        <ThemeToggle className="shrink-0" />
      </div>

      <header className="card p-5 sm:p-8 md:p-10 mb-8 md:mb-10">
        <div className="flex flex-col md:flex-row gap-6 sm:gap-8 lg:gap-10 items-center md:items-start">
          <div className="shrink-0 w-44 sm:w-52 md:w-60">
            <div className="relative aspect-[2/3] w-full overflow-hidden rounded-2xl shadow-xl ring-1 ring-divider/80 bg-surface-hover">
              {book.cover ? (
                <Image
                  src={book.cover}
                  alt={`جلد کتاب ${book.title}`}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 208px, 240px"
                  priority
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-surface-active/50">
                  <svg className="h-20 w-20 text-tertiary" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253v-13Z" />
                  </svg>
                </div>
              )}
              <div
                className="pointer-events-none absolute inset-y-0 right-0 w-3.5 bg-gradient-to-l from-black/25 to-transparent"
                aria-hidden="true"
              />
            </div>
          </div>

          <div className="flex-1 min-w-0 text-center md:text-right">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold leading-snug mb-4">
              {book.title}
            </h1>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 text-xs sm:text-sm text-secondary mb-5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-hover border border-divider/80">
                <span className="text-tertiary">نویسنده:</span>
                <span className="font-medium text-primary">{book.authors.join("، ")}</span>
              </span>
              {book.translator && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-hover border border-divider/80">
                  <span className="text-tertiary">مترجم:</span>
                  <span className="font-medium text-primary">{book.translator}</span>
                </span>
              )}
              {book.sourceEdition && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-hover border border-divider/80">
                  <span className="text-tertiary">ویرایش:</span>
                  <span className="font-medium text-primary">{book.sourceEdition}</span>
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-light/70 text-accent font-medium border border-accent/20">
                {readableCount} بخش آمادهٔ مطالعه
              </span>
            </div>

            {book.description && (
              <p className="text-sm sm:text-base text-secondary leading-relaxed mb-6 max-w-2xl mx-auto md:mx-0">
                {book.description}
              </p>
            )}

            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center md:justify-start gap-3">
              {firstReadableSection && (
                <Link
                  href={sectionUrl(book.slug, firstReadableSection.slug)}
                  className="btn btn-primary btn-lg no-underline"
                >
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253v-13zm0 0C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                  <span>شروع مطالعه</span>
                </Link>
              )}
              <BookSearchButton bookSlug={book.slug} bookTitle={book.title} />
            </div>
          </div>
        </div>
      </header>

      <ContinueReading books={serializableBooks} bookSlug={book.slug} />

      <section aria-labelledby="sections-heading" className="card p-4 sm:p-6 md:p-8">
        <div className="flex items-center justify-between gap-2 pb-4 mb-2 border-b border-divider/80">
          <h2 id="sections-heading" className="text-xl sm:text-2xl font-bold text-primary">
            فهرست بخش‌های کتاب
          </h2>
          <span className="text-xs sm:text-sm text-secondary font-mono">
            {book.sections.length} بخش
          </span>
        </div>
        <SectionProgressList
          sections={serializableBook?.sections || []}
          bookSlug={bookSlug}
        />
      </section>
    </main>
  );
}
