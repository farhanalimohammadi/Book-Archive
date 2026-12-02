import { readFileSync, readdirSync, statSync, existsSync } from "fs";
import { join, extname, basename, relative } from "path";
import { globSync } from "glob";
import { compile } from "@mdx-js/mdx";
import { z } from "zod";
import matter from "gray-matter";
import { resolveSectionMdxFilename } from "./extract-pages";

// ============================================================================
// Schemas
// ============================================================================

const BookManifestSchema = z.object({
  schemaVersion: z.number().int().positive(),
  id: z.string().min(1),
  slug: z.string().min(1),
  title: z.string().min(1),
  authors: z.array(z.string()).min(1),
  translator: z.string().optional(),
  sourceEdition: z.string().optional(),
  description: z.string().optional(),
  cover: z.string().optional(),
  sections: z.array(
    z.object({
      id: z.string().min(1),
      slug: z.string().min(1),
      title: z.string().min(1),
      kind: z.enum(["preface", "chapter", "glossary"]),
      status: z.enum(["planned", "in-progress", "complete"]),
      file: z.string().min(1).optional(),
    })
  ),
});

type BookManifest = z.infer<typeof BookManifestSchema>;
type SectionManifest = BookManifest["sections"][0];

// ============================================================================
// Types
// ============================================================================

export interface ValidationError {
  code: string;
  message: string;
  file: string;
  line?: number;
  column?: number;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
}

// ============================================================================
// Constants
// ============================================================================

const RESERVED_BOOK_SLUGS = new Set(["api", "settings"]);

function normalizeDigits(s: string): string {
  return s.replace(/[۰-۹]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0x06f0 + 0x30));
}

function getLineFromPos(content: string, pos: number): number {
  return content.slice(0, pos).split("\n").length;
}

// ============================================================================
// Validation Functions
// ============================================================================

function checkDuplicateBooks(books: BookManifest[], errors: ValidationError[]) {
  const seenIds = new Map<string, BookManifest>();
  const seenSlugs = new Map<string, BookManifest>();

  for (const book of books) {
    if (seenIds.has(book.id)) {
      errors.push({
        code: "DUPLICATE_BOOK_ID",
        message: `Duplicate book ID: ${book.id}`,
        file: `content/books/${book.id}/book.json`,
      });
    }
    seenIds.set(book.id, book);

    if (seenSlugs.has(book.slug)) {
      errors.push({
        code: "DUPLICATE_BOOK_SLUG",
        message: `Duplicate book slug: ${book.slug}`,
        file: `content/books/${book.id}/book.json`,
      });
    }
    seenSlugs.set(book.slug, book);
  }
}

function checkReservedSlugs(books: BookManifest[], errors: ValidationError[]) {
  for (const book of books) {
    if (RESERVED_BOOK_SLUGS.has(book.slug)) {
      errors.push({
        code: "RESERVED_BOOK_SLUG",
        message: `Book slug "${book.slug}" is reserved`,
        file: `content/books/${book.id}/book.json`,
      });
    }
  }
}

function checkDigitCollisions(books: BookManifest[], errors: ValidationError[]) {
  for (const book of books) {
    const normalized = normalizeDigits(book.slug);
    for (const other of books) {
      if (book.id !== other.id && normalizeDigits(other.slug) === normalized) {
        errors.push({
          code: "BOOK_SLUG_DIGIT_COLLISION",
          message: `Book slug "${book.slug}" collides with "${other.slug}" after digit normalization`,
          file: `content/books/${book.id}/book.json`,
        });
      }
    }
  }
}

function checkDuplicateSections(book: BookManifest, errors: ValidationError[]) {
  const seenIds = new Map<string, SectionManifest>();
  const seenSlugs = new Map<string, SectionManifest>();

  for (const section of book.sections) {
    if (seenIds.has(section.id)) {
      errors.push({
        code: "DUPLICATE_SECTION_ID",
        message: `Duplicate section ID in book "${book.id}": ${section.id}`,
        file: `content/books/${book.id}/book.json`,
      });
    }
    seenIds.set(section.id, section);

    if (seenSlugs.has(section.slug)) {
      errors.push({
        code: "DUPLICATE_SECTION_SLUG",
        message: `Duplicate section slug in book "${book.id}": ${section.slug}`,
        file: `content/books/${book.id}/book.json`,
      });
    }
    seenSlugs.set(section.slug, section);

    // Check digit collision within book
    const normalized = normalizeDigits(section.slug);
    for (const other of book.sections) {
      if (section.id !== other.id && normalizeDigits(other.slug) === normalized) {
        errors.push({
          code: "SECTION_SLUG_DIGIT_COLLISION",
          message: `Section slug "${section.slug}" collides with "${other.slug}" after digit normalization in book "${book.id}"`,
          file: `content/books/${book.id}/book.json`,
        });
      }
    }
  }
}

function checkUnsupportedStatus(book: BookManifest, errors: ValidationError[]) {
  const validStatuses = ["planned", "in-progress", "complete"] as const;
  for (const section of book.sections) {
    if (!validStatuses.includes(section.status)) {
      errors.push({
        code: "UNSUPPORTED_SECTION_STATUS",
        message: `Section "${section.id}" has unsupported status: ${section.status}`,
        file: `content/books/${book.id}/book.json`,
      });
    }
  }
}

function findMdxFile(bookId: string, section: SectionManifest): string | null {
  const filename = resolveSectionMdxFilename(bookId, section);
  if (!filename) return null;
  const path = join("content/books", bookId, "sections", filename);
  return existsSync(path) ? path : null;
}

async function validateMdxContent(
  book: BookManifest,
  section: SectionManifest,
  errors: ValidationError[]
): Promise<void> {
  const mdxPath = findMdxFile(book.id, section);
  if (!mdxPath) {
    if (section.status !== "planned") {
      errors.push({
        code: "MISSING_MDX_FILE",
        message: `Section "${section.id}" (${section.status}) has no MDX file`,
        file: `content/books/${book.id}/sections/${section.slug}.mdx`,
      });
    }
    return;
  }

  const content = readFileSync(mdxPath, "utf-8");
  const { data: frontmatter, content: mdxContent } = matter(content);

  // Check for content outside BookPage in readable sections
  if (section.status !== "planned") {
    // Use MDX compiler to get AST (validate syntax)
    await compile(mdxContent, {
      development: false,
      outputFormat: "function-body",
    });

    // Check for duplicate page IDs and extract pages
      const pageIdRegex = /<BookPage\s+id=["']([^"']+)["']/g;
      const pageIds = new Map<string, { line: number; sourcePage: string }>();
      let match;
      while ((match = pageIdRegex.exec(mdxContent)) !== null) {
        const pageId = match[1];
        const sourcePageMatch = mdxContent.slice(match.index).match(/sourcePage=["']([^"']+)["']/);
        const sourcePage = sourcePageMatch ? sourcePageMatch[1] : "unknown";
        const line = getLineFromPos(mdxContent, match.index);

        if (pageIds.has(pageId)) {
          errors.push({
            code: "DUPLICATE_PAGE_ID",
            message: `Duplicate page ID "${pageId}" in section "${section.id}"`,
            file: mdxPath,
            line: line,
          });
        }
        pageIds.set(pageId, { line, sourcePage });
      }

      // Check if readable section has no BookPage blocks
      const isReadable = section.status === "in-progress" || section.status === "complete";
      if (pageIds.size === 0 && isReadable) {
        errors.push({
          code: "EMPTY_READABLE_SECTION",
          message: `Readable section "${section.id}" has no BookPage blocks`,
          file: mdxPath,
        });
      }

      // Check for footnote references
      const footnoteRefRegex = /\[\^(\d+)\]/g;
      const footnoteDefRegex = /^\[\^(\d+)\]:\s*(.+)$/gm;
      const refs = new Set<string>();
      let refMatch;
      while ((refMatch = footnoteRefRegex.exec(mdxContent)) !== null) {
        refs.add(refMatch[1]);
      }
      const defs = new Set<string>();
      let defMatch;
      while ((defMatch = footnoteDefRegex.exec(mdxContent)) !== null) {
        defs.add(defMatch[1]);
      }
      for (const ref of refs) {
        if (!defs.has(ref)) {
          errors.push({
            code: "UNRESOLVED_FOOTNOTE",
            message: `Unresolved footnote reference [^${ref}] in section "${section.id}"`,
            file: mdxPath,
          });
        }
      }

      // Check for local asset references (images)
      const imageRegex = /!\[([^\]]*)\]\(([^)]+)\)/g;
      let imgMatch;
      while ((imgMatch = imageRegex.exec(mdxContent)) !== null) {
        const imgPath = imgMatch[2];
        if (imgPath.startsWith("/books/") && !existsSync(join("public", imgPath))) {
          errors.push({
            code: "MISSING_LOCAL_ASSET",
            message: `Missing local asset: ${imgPath}`,
            file: mdxPath,
            line: getLineFromPos(mdxContent, imgMatch.index),
          });
        }
      }
    }
}

function checkMissingAssets(book: BookManifest, errors: ValidationError[]) {
  if (book.cover && !existsSync(join("public", book.cover))) {
    errors.push({
      code: "MISSING_COVER",
      message: `Missing cover image: ${book.cover}`,
      file: `content/books/${book.id}/book.json`,
    });
  }
}

// ============================================================================
// Main Validation Entry Point
// ============================================================================

export async function validateCatalog(booksDir: string = "content/books"): Promise<ValidationResult> {
  const errors: ValidationError[] = [];

  // Discover all book.json manifests
  const manifestPaths = globSync(join(booksDir, "*/book.json"));

  if (manifestPaths.length === 0) {
    errors.push({
      code: "NO_BOOKS_FOUND",
      message: `No book manifests found in ${booksDir}`,
      file: booksDir,
    });
    return { valid: false, errors };
  }

  const books: BookManifest[] = [];

  // Parse and validate each manifest
  for (const manifestPath of manifestPaths) {
    try {
      const content = readFileSync(manifestPath, "utf-8");
      const parsed = JSON.parse(content);
      const result = BookManifestSchema.safeParse(parsed);

      if (!result.success) {
        for (const issue of result.error.issues) {
          errors.push({
            code: "INVALID_MANIFEST",
            message: `${issue.path.join(".")}: ${issue.message}`,
            file: manifestPath,
          });
        }
        continue;
      }

      books.push(result.data);
    } catch (e) {
      errors.push({
        code: "MANIFEST_PARSE_ERROR",
        message: `Failed to parse ${manifestPath}: ${e instanceof Error ? e.message : String(e)}`,
        file: manifestPath,
      });
    }
  }

  // Cross-book validations
  checkDuplicateBooks(books, errors);
  checkReservedSlugs(books, errors);
  checkDigitCollisions(books, errors);

  // Per-book validations
  for (const book of books) {
    checkDuplicateSections(book, errors);
    checkUnsupportedStatus(book, errors);
    checkMissingAssets(book, errors);

    // Section validations
    for (const section of book.sections) {
      await validateMdxContent(book, section, errors);
    }
  }

  return { valid: errors.length === 0, errors };
}