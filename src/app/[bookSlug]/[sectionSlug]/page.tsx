import { notFound } from "next/navigation";
import {
  getBookBySlug,
  getSectionBySlug,
  validateSectionSlug,
  bookUrl,
  sectionUrl,
  BOOKS,
  type BookManifest,
  type BookSection,
} from "@/lib/books";
import { mdxComponents } from "@/components/MDXComponents";
import { Toolbar } from "@/components/reader/Toolbar";
import { StudyDrawer } from "@/components/reader/StudyDrawer";
import { StudyDrawerProvider } from "@/lib/studyDrawerContext";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { PageObserver, PageProvider } from "@/components/reader/PageObserver";
import { HighlightManager } from "@/components/reader/HighlightManager";
import { ReaderShortcuts } from "@/components/reader/ReaderShortcuts";
import Link from "next/link";
import type { Metadata } from "next";

interface Props {
  params: Promise<{ bookSlug: string; sectionSlug: string }>;
}

export async function generateStaticParams() {
  const params: { bookSlug: string; sectionSlug: string }[] = [];
  for (const book of BOOKS) {
    for (const section of book.sections) {
      if (section.status !== "planned") {
        params.push({ bookSlug: book.slug, sectionSlug: section.slug });
      }
    }
  }
  return params;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { bookSlug: encodedBookSlug, sectionSlug: encodedSectionSlug } = await params;
  const bookSlug = decodeURIComponent(encodedBookSlug);
  const sectionSlug = decodeURIComponent(encodedSectionSlug);
  const section = getSectionBySlug(bookSlug, sectionSlug);
  if (!section) return { title: "یافت نشد" };
  return {
    title: section.title,
  };
}

// Non-async wrapper that provides PageProvider context
function SectionPageWrapper({
  book,
  section,
  SectionMDX,
  breadcrumbItems,
}: {
  book: BookManifest;
  section: BookSection;
  SectionMDX: React.ComponentType<Record<string, unknown>> | undefined;
  breadcrumbItems: { label: string; href?: string }[];
}) {
  const readableSections = book.sections.filter((s) => s.status !== "planned");
  const currentIndex = readableSections.findIndex((s) => s.slug === section.slug);
  const prevSection = currentIndex > 0 ? readableSections[currentIndex - 1] : null;
  const nextSection =
    currentIndex >= 0 && currentIndex < readableSections.length - 1
      ? readableSections[currentIndex + 1]
      : null;

  return (
    <PageProvider pages={section.pages || []}>
      <StudyDrawerProvider>
        {/* Toolbar - Client Component */}
        <Toolbar
          bookSlug={book.slug}
          sectionSlug={section.slug}
          pages={section.pages || []}
        />

        {/* Main Content */}
        <main className="pt-toolbar pb-16 min-h-screen">
          <div className="container">
            {/* Paper Surface */}
            <article className="bg-surface rounded-2xl shadow-lg overflow-hidden prose max-w-none">
              <div className="p-6 md:p-8 lg:p-10" id="page-content">
                {/* PageObserver tracks active page and saves reading position */}
                <PageObserver
                  pages={section.pages || []}
                  bookSlug={book.slug}
                  sectionSlug={section.slug}
                />
                <HighlightManager
                  bookSlug={book.slug}
                  sectionSlug={section.slug}
                />
                <ReaderShortcuts />

                <div className="space-y-8" id="section-content">
                  {/* Section Header */}
                  <header className="mb-4">
                    <Breadcrumb items={breadcrumbItems} className="mb-6" />
                    <h1 className="text-3xl md:text-4xl font-bold">{section.title}</h1>
                  </header>

                  {/* MDX Content - rendered directly by server component */}
                  <div id="section-content">
                    {SectionMDX ? (
                      <SectionMDX components={mdxComponents} />
                    ) : (
                      <div className="section-page">
                        <p className="text-secondary">
                          محتوای این بخش در حال توسعه است.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Footer navigation */}
                  <nav className="mt-12 pt-6 border-t border-divider" aria-label="ناوبری بخش‌ها">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        {prevSection ? (
                          <Link
                            href={sectionUrl(book.slug, prevSection.slug)}
                            className="flex flex-col p-3 rounded-xl border border-divider hover:border-accent/50 hover:bg-surface-hover transition-fast focus-ring no-underline"
                          >
                            <span className="text-xs text-tertiary mb-1">→ بخش قبلی</span>
                            <span className="font-medium text-primary truncate">{prevSection.title}</span>
                          </Link>
                        ) : (
                          <div className="hidden sm:block" />
                        )}
                      </div>

                      <div className="flex items-center justify-center">
                        <Link
                          href={bookUrl(book.slug)}
                          className="text-sm font-medium text-accent hover:bg-accent-light px-4 py-2 rounded-lg transition-fast focus-ring no-underline"
                        >
                          فهرست کتاب
                        </Link>
                      </div>

                      <div>
                        {nextSection ? (
                          <Link
                            href={sectionUrl(book.slug, nextSection.slug)}
                            className="flex flex-col items-end p-3 rounded-xl border border-divider hover:border-accent/50 hover:bg-surface-hover transition-fast focus-ring no-underline text-left"
                          >
                            <span className="text-xs text-tertiary mb-1">بخش بعدی ←</span>
                            <span className="font-medium text-primary truncate w-full text-left">{nextSection.title}</span>
                          </Link>
                        ) : (
                          <div className="hidden sm:block" />
                        )}
                      </div>
                    </div>
                  </nav>
                </div>
              </div>
            </article>
          </div>
        </main>

        {/* Study Drawer - Client Component */}
        <StudyDrawer
          position="right"
          section={{ slug: section.slug, bookSlug: book.slug }}
          bookSections={book.sections.map((s) => ({ slug: s.slug, title: s.title }))}
        />
      </StudyDrawerProvider>
    </PageProvider>
  );
}

export default async function SectionPage({ params }: Props) {
  const { bookSlug: encodedBookSlug, sectionSlug: encodedSectionSlug } = await params;
  const bookSlug = decodeURIComponent(encodedBookSlug);
  const sectionSlug = decodeURIComponent(encodedSectionSlug);

  const validation = validateSectionSlug(bookSlug, sectionSlug);
  if (!validation.valid) {
    notFound();
  }

  const book = getBookBySlug(bookSlug);
  const section = getSectionBySlug(bookSlug, sectionSlug);

  if (!book || !section) {
    notFound();
  }

  if (section.status === "planned") {
    notFound();
  }

  // Get the MDX component (compiled by @mdx-js/loader in production)
  const SectionMDX = section.mdx as React.ComponentType<Record<string, unknown>> | undefined;

  const breadcrumbItems = [
    { label: "کتابخانه", href: "/" },
    { label: book.title, href: bookUrl(book.slug) },
    { label: section.title },
  ];

  return (
    <div className="min-h-screen bg-env" dir="rtl">
      <SectionPageWrapper
        book={book}
        section={section}
        SectionMDX={SectionMDX}
        breadcrumbItems={breadcrumbItems}
      />
    </div>
  );
}