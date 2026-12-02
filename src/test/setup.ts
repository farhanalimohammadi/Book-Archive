// Vitest setup file to mock books module and MDX imports for tests
import { vi } from 'vitest';

// Mock MDX modules first (needed if catalog.ts is imported directly)
vi.mock('@/content/books/building-microservices/sections/chapter-01.mdx', () => ({
  default: () => null,
}));

vi.mock('@/content/books/building-microservices/sections/chapter-02.mdx', () => ({
  default: () => null,
}));

vi.mock('@/content/books/building-microservices/sections/chapter-03.mdx', () => ({
  default: () => null,
}));

// Mock the books module using the relative path that the test file uses
vi.mock('../lib/books', () => {
  const mockCatalog = {
    books: [
      {
        id: 'test-book',
        slug: 'اسم-کتاب',
        title: 'اسم کتاب',
        authors: ['نویسنده نمونه'],
        translator: 'مترجم نمونه',
        sourceEdition: 'چاپ اول، ۱۴۰۰',
        description: 'توضیحات کتاب نمونه',
        cover: '/books/test-book/cover.webp',
        sections: [
          { id: 'sec-preface', slug: 'مقدمه', title: 'مقدمه', kind: 'preface', status: 'complete', mdx: null },
          { id: 'sec-chapter-03', slug: '۳', title: 'فصل سوم', kind: 'chapter', status: 'complete', mdx: null },
          { id: 'sec-glossary', slug: 'دیکشنری', title: 'دیکشنری', kind: 'glossary', status: 'complete', mdx: null },
        ],
      },
    ],
  };

  const normalize = (s: string) => s.replace(/[۰-۹]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0x06f0 + 0x30));

  return {
    BOOKS: mockCatalog.books,
    CATALOG: mockCatalog,
    getBookBySlug: (slug: string) => mockCatalog.books.find((b) => b.slug === slug),
    getSectionBySlug: (bookSlug: string, sectionSlug: string) => {
      const book = mockCatalog.books.find((b) => b.slug === bookSlug);
      return book?.sections.find((s) => s.slug === sectionSlug);
    },
    getPageById: () => undefined,
    validateBookSlug: (slug: string) => {
      if (!slug || slug.includes('/')) return { valid: false, reason: 'empty or contains separator' };
      if (['api', 'settings'].includes(slug)) return { valid: false, reason: 'reserved' };
      const norm = normalize(slug);
      if (mockCatalog.books.some((b) => normalize(b.slug) === norm && b.slug !== slug)) {
        return { valid: false, reason: 'digit-form collision' };
      }
      return { valid: true };
    },
    validateSectionSlug: (bookSlug: string, sectionSlug: string) => {
      if (!sectionSlug || sectionSlug.includes('/')) return { valid: false, reason: 'empty or contains separator' };
      const book = mockCatalog.books.find((b) => b.slug === bookSlug);
      if (!book) return { valid: false, reason: 'book not found' };
      const norm = normalize(sectionSlug);
      if (book.sections.some((s) => normalize(s.slug) === norm && s.slug !== sectionSlug)) {
        return { valid: false, reason: 'digit-form collision' };
      }
      return { valid: true };
    },
    bookUrl: (slug: string) => `/${encodeURIComponent(slug)}`,
    sectionUrl: (bookSlug: string, sectionSlug: string) => `/${encodeURIComponent(bookSlug)}/${encodeURIComponent(sectionSlug)}`,
    sectionAnchorUrl: (bookSlug: string, sectionSlug: string, pageId: string) => `/${encodeURIComponent(bookSlug)}/${encodeURIComponent(sectionSlug)}#page-${pageId}`,
  };
});