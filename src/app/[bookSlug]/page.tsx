import { notFound } from "next/navigation";
import Image from "next/image";
import { getBookBySlug, BOOKS } from "@/lib/books";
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
  const breadcrumbItems = [
    { label: "کتابخانه", href: "/" },
    { label: book.title },
  ];

  return (
    <main className="flex-1 container py-8 md:py-12">
      <div className="flex items-center justify-between gap-4 mb-8">
        <Breadcrumb items={breadcrumbItems} />
        <ThemeToggle />
      </div>

      <header className="mb-8 md:mb-12">
        <div className="flex flex-col md:flex-row gap-8">
          <div className="shrink-0 w-full md:w-64">
            {book.cover ? (
              <Image
                src={book.cover}
                alt={` جلد کتاب ${book.title}`}
                width={256}
                height={384}
                className="rounded-xl shadow-xl object-cover"
                priority
              />
            ) : (
              <div className="aspect-2/3 rounded-xl bg-divider flex items-center justify-center shrink-0">
                <svg className="h-24 w-24 text-tertiary" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253v-13Z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0Z" />
                </svg>
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <h1 className="text-3xl md:text-4xl font-bold mb-4">{book.title}</h1>

            <div className="flex flex-wrap gap-4 text-secondary mb-4">
              <p>نویسنده: <span className="font-medium text-primary">{book.authors.join("، ")}</span></p>
              {book.translator && (
                <p>مترجم: <span className="font-medium text-primary">{book.translator}</span></p>
              )}
              {book.sourceEdition && (
                <p>ویرایش: <span className="font-medium text-primary">{book.sourceEdition}</span></p>
              )}
            </div>

            <p className="prose max-w-none text-secondary mb-6">{book.description}</p>

            <BookSearchButton bookSlug={book.slug} bookTitle={book.title} />

            <ContinueReading books={serializableBooks} bookSlug={book.slug} />
          </div>
        </div>
      </header>

      <section aria-labelledby="sections-heading">
        <h2 id="sections-heading" className="text-2xl font-semibold mb-6">
          بخش‌های کتاب
        </h2>
        <SectionProgressList
          sections={serializableBook?.sections || []}
          bookSlug={bookSlug}
        />
      </section>
    </main>
  );
}