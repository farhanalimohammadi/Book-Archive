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

        {/* Main Reading Surface */}
        <main className="pt-toolbar pb-16 min-h-screen">
          <div className="reader-container pt-4 sm:pt-7">
            {/* Paper Surface */}
            <article className="bg-surface border border-divider/80 rounded-2xl sm:rounded-3xl shadow-paper">
              <div className="px-4 py-6 sm:px-8 sm:py-10 md:px-12 md:py-12" id="page-content">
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

                <div className="reader-prose space-y-6">
                  {/* Section Header */}
                  <header className="pb-6 border-b border-divider/80">
                    <Breadcrumb items={breadcrumbItems} className="mb-4" />
                    <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold leading-snug text-primary">
                      {section.title}
                    </h1>
                  </header>

                  {/* MDX Content */}
                  <div id="section-content">
                    {SectionMDX ? (
                      <SectionMDX components={mdxComponents} />
                    ) : (
                      <div className="py-12 text-center">
                        <p className="text-secondary">
                          محتوای این بخش در حال توسعه است.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Footer navigation */}
                  <nav className="mt-12 pt-8 border-t border-divider" aria-label="ناوبری بخش‌ها">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-stretch">
                      <div>
                        {prevSection ? (
                          <Link
                            href={sectionUrl(book.slug, prevSection.slug)}
                            className="group h-full flex flex-col justify-center p-3.5 rounded-xl bg-surface-hover/50 border border-divider hover:border-accent/50 hover:bg-surface-hover transition-fast focus-ring no-underline"
                          >
                            <span className="inline-flex items-center gap-1 text-xs text-tertiary mb-1">
                              <svg className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                              </svg>
                              <span>بخش قبلی</span>
                            </span>
                            <span className="font-semibold text-sm text-primary group-hover:text-accent transition-fast truncate">
                              {prevSection.title}
                            </span>
                          </Link>
                        ) : (
                          <div className="hidden sm:block" />
                        )}
                      </div>

                      <div className="flex items-center justify-center">
                        <Link
                          href={bookUrl(book.slug)}
                          className="btn btn-secondary btn-sm sm:btn w-full sm:w-auto no-underline"
                        >
                          فهرست کتاب
                        </Link>
                      </div>

                      <div>
                        {nextSection ? (
                          <Link
                            href={sectionUrl(book.slug, nextSection.slug)}
                            className="group h-full flex flex-col justify-center items-end p-3.5 rounded-xl bg-surface-hover/50 border border-divider hover:border-accent/50 hover:bg-surface-hover transition-fast focus-ring no-underline text-left"
                          >
                            <span className="inline-flex items-center gap-1 text-xs text-tertiary mb-1">
                              <span>بخش بعدی</span>
                              <svg className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                              </svg>
                            </span>
                            <span className="font-semibold text-sm text-primary group-hover:text-accent transition-fast truncate w-full text-left">
                              {nextSection.title}
                            </span>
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

        {/* Study Drawer - Client Component (auto-adapts to desktop side panel / mobile bottom sheet) */}
        <StudyDrawer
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
