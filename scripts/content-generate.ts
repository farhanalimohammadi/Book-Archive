#!/usr/bin/env tsx

import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { join, relative, dirname } from "path";
import { globSync } from "glob";
import { validateCatalog } from "./validate";
import matter from "gray-matter";
import { extractPagesFromMdx, extractPageSearchEntries, resolveSectionMdxFilename } from "./extract-pages";

// ============================================================================
// Types
// ============================================================================

interface BookManifest {
  schemaVersion: number;
  id: string;
  slug: string;
  title: string;
  authors: string[];
  translator?: string;
  sourceEdition?: string;
  description?: string;
  cover?: string;
  sections: SectionManifest[];
}

interface SectionManifest {
  id: string;
  slug: string;
  title: string;
  kind: "preface" | "chapter" | "glossary";
  status: "planned" | "in-progress" | "complete";
  file?: string;
}

interface PageManifest {
  id: string;
  sourcePage: string;
  order: number;
}

function getMdxImportPath(bookId: string, section: SectionManifest): string {
  const filename = resolveSectionMdxFilename(bookId, section);
  if (!filename) throw new Error(`MDX file not found for section "${section.id}" (slug: ${section.slug}) in ${bookId}`);
  return `@/content/books/${bookId}/sections/${filename}`;
}

function getMdxFilePath(bookId: string, section: SectionManifest): string {
  const filename = resolveSectionMdxFilename(bookId, section);
  if (!filename) throw new Error(`MDX file not found for section "${section.id}" (slug: ${section.slug}) in ${bookId}`);
  return join("content/books", bookId, "sections", filename);
}

// ============================================================================
// Main Generation
// ============================================================================

async function generateCatalog(): Promise<void> {
  console.log("🔍 Validating content...");
  const validation = await validateCatalog();
  if (!validation.valid) {
    console.error("❌ Validation failed, aborting generation");
    for (const error of validation.errors) {
      const location = error.line ? `${error.file}:${error.line}` : error.file;
      console.error(`  [${error.code}] ${location}: ${error.message}`);
    }
    process.exit(1);
  }
  console.log("✅ Validation passed");

  console.log("📦 Generating catalog...");

  const manifestPaths = globSync(join("content/books", "*/book.json"));
  const books: BookManifest[] = [];

  for (const manifestPath of manifestPaths) {
    const content = readFileSync(manifestPath, "utf-8");
    books.push(JSON.parse(content));
  }

  // Sort books by ID for deterministic output
  books.sort((a, b) => a.id.localeCompare(b.id));

  // Generate catalog.ts
  const imports: string[] = [];
  const bookEntries: string[] = [];
  const searchDocuments: {
    bookId: string;
    bookSlug: string;
    bookTitle: string;
    sectionId: string;
    sectionSlug: string;
    sectionTitle: string;
    pageId: string;
    sourcePage: string;
    text: string;
  }[] = [];

  for (const book of books) {
    const sectionEntries: string[] = [];

    for (const section of book.sections) {
      if (section.status === "planned") {
        // Planned sections don't have MDX
        sectionEntries.push(
          `        { id: ${JSON.stringify(section.id)}, slug: ${JSON.stringify(section.slug)}, title: ${JSON.stringify(section.title)}, kind: ${JSON.stringify(section.kind)}, status: ${JSON.stringify(section.status)} }`
        );
      } else {
        const importName = `mdx_${book.id}_${section.id}`.replace(/[^a-zA-Z0-9_]/g, "_");
        const importPath = getMdxImportPath(book.id, section);
        imports.push(`import ${importName} from ${JSON.stringify(importPath)};`);

        // Extract page data for this section
        const mdxPath = getMdxFilePath(book.id, section);
        let pages: PageManifest[] = [];
        if (existsSync(mdxPath)) {
          pages = await extractPagesFromMdx(mdxPath);
          const searchEntries = extractPageSearchEntries(mdxPath);
          for (const entry of searchEntries) {
            searchDocuments.push({
              bookId: book.id,
              bookSlug: book.slug,
              bookTitle: book.title,
              sectionId: section.id,
              sectionSlug: section.slug,
              sectionTitle: section.title,
              pageId: entry.pageId,
              sourcePage: entry.sourcePage,
              text: entry.text,
            });
          }
        }

        const pagesData = pages.length > 0
          ? `\n        pages: [\n${pages.map(p => `          { id: ${JSON.stringify(p.id)}, sourcePage: ${JSON.stringify(p.sourcePage)}, order: ${p.order} }`).join(",\n")}\n        ]`
          : `        pages: []`;

        sectionEntries.push(
          `        { id: ${JSON.stringify(section.id)}, slug: ${JSON.stringify(section.slug)}, title: ${JSON.stringify(section.title)}, kind: ${JSON.stringify(section.kind)}, status: ${JSON.stringify(section.status)}, mdx: ${importName},${pagesData} }`
        );
      }
    }

    bookEntries.push(`    {
      id: ${JSON.stringify(book.id)},
      slug: ${JSON.stringify(book.slug)},
      title: ${JSON.stringify(book.title)},
      authors: ${JSON.stringify(book.authors)},
      ${book.translator ? `translator: ${JSON.stringify(book.translator)},` : ""}
      ${book.sourceEdition ? `sourceEdition: ${JSON.stringify(book.sourceEdition)},` : ""}
      ${book.description ? `description: ${JSON.stringify(book.description)},` : ""}
      ${book.cover ? `cover: ${JSON.stringify(book.cover)},` : ""}
      sections: [
${sectionEntries.join(",\n")}
      ],
    }`);
  }

  const catalogContent = `// Generated by content:generate — DO NOT EDIT MANUALLY
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import type { BookPageProps } from "@/components/BookPage";

${imports.join("\n")}

export interface BookSection {
  id: string;
  slug: string;
  title: string;
  kind: "preface" | "chapter" | "glossary";
  status: "planned" | "in-progress" | "complete";
  mdx?: unknown; // MDX module, only present for non-planned sections
  pages?: PageManifest[]; // Page metadata for client-side navigation
}

export interface BookManifest {
  id: string;
  slug: string;
  title: string;
  authors: string[];
  translator?: string;
  sourceEdition?: string;
  description?: string;
  cover?: string;
  sections: BookSection[];
}

export interface PageManifest {
  id: string;
  sourcePage: string;
  order: number;
}

// Type aliases for backward compatibility
export type Book = BookManifest;
export type Section = BookSection;

export interface Page {
  id: string;
  label: string;
  content: string;
}

export const CATALOG: { books: BookManifest[] } = {
  books: [
${bookEntries.join(",\n")}
  ],
} as const;

// Export BOOKS array for backward compatibility with routes
export const BOOKS = CATALOG.books;

// Lookup helpers
export function getBookBySlug(slug: string): BookManifest | undefined {
  return CATALOG.books.find((b) => b.slug === slug);
}

export function getSectionBySlug(bookSlug: string, sectionSlug: string): BookSection | undefined {
  const book = getBookBySlug(bookSlug);
  if (!book) return undefined;
  return book.sections.find((s) => s.slug === sectionSlug);
}

export function getPageById(section: BookSection, pageId: string): Page | undefined {
  // In production, pages are extracted from MDX at compile time
  // This is a stub for the API compatibility
  return undefined;
}

// Reserved root slugs that cannot be used as book slugs
const RESERVED_BOOK_SLUGS = new Set(['api', 'settings']);

// Normalize Persian/Extended Arabic digits to ASCII for collision detection
function normalizeDigits(s: string): string {
  return s.replace(/[۰-۹]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0x06f0 + 0x30));
}

// Validate book slug: non-empty, no path separators, not reserved, no digit-form collision
export function validateBookSlug(slug: string): { valid: boolean; reason?: string } {
  if (!slug || slug.includes('/')) {
    return { valid: false, reason: 'empty or contains separator' };
  }
  if (RESERVED_BOOK_SLUGS.has(slug)) {
    return { valid: false, reason: 'reserved' };
  }
  const norm = normalizeDigits(slug);
  if (CATALOG.books.some((b) => normalizeDigits(b.slug) === norm && b.slug !== slug)) {
    return { valid: false, reason: 'digit-form collision' };
  }
  return { valid: true };
}

// Validate section slug within a book: non-empty, no path separators, no digit-form collision
export function validateSectionSlug(
  bookSlug: string,
  sectionSlug: string
): { valid: boolean; reason?: string } {
  if (!sectionSlug || sectionSlug.includes('/')) {
    return { valid: false, reason: 'empty or contains separator' };
  }
  const book = getBookBySlug(bookSlug);
  if (!book) {
    return { valid: false, reason: 'book not found' };
  }
  const norm = normalizeDigits(sectionSlug);
  if (book.sections.some((s) => normalizeDigits(s.slug) === norm && s.slug !== sectionSlug)) {
    return { valid: false, reason: 'digit-form collision' };
  }
  return { valid: true };
}

// URL construction — serialize each segment exactly once via encodeURIComponent
export function bookUrl(slug: string): string {
  return \`/\${encodeURIComponent(slug)}\`;
}

export function sectionUrl(bookSlug: string, sectionSlug: string): string {
  return \`/\${encodeURIComponent(bookSlug)}/\${encodeURIComponent(sectionSlug)}\`;
}

export function sectionAnchorUrl(bookSlug: string, sectionSlug: string, pageId: string): string {
  return \`\${sectionUrl(bookSlug, sectionSlug)}#page-\${pageId}\`;
}
`;

  const outputPath = join("src/lib/catalog.ts");
  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, catalogContent, "utf-8");

  console.log(`✅ Catalog generated at ${outputPath}`);

  const searchIndexPath = join("src/lib/search-index.ts");
  const searchIndexContent = `// Generated by content:generate — DO NOT EDIT MANUALLY

export interface SearchDocument {
  bookId: string;
  bookSlug: string;
  bookTitle: string;
  sectionId: string;
  sectionSlug: string;
  sectionTitle: string;
  pageId: string;
  sourcePage: string;
  text: string;
}

export const SEARCH_INDEX: SearchDocument[] = ${JSON.stringify(searchDocuments, null, 2)};
`;
  writeFileSync(searchIndexPath, searchIndexContent, "utf-8");
  console.log(`✅ Search index generated at ${searchIndexPath} (${searchDocuments.length} pages)`);
}

generateCatalog().catch((err) => {
  console.error("Generation failed:", err);
  process.exit(1);
});