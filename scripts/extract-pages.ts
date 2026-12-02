import { compile } from "@mdx-js/mdx";
import { readFileSync, existsSync } from "fs";
import { join } from "path";

const LEGACY_SLUG_TO_FILE: Record<string, string> = {
  "مقدمه": "preface.mdx",
  "۳": "chapter-03.mdx",
  "دیکشنری": "glossary.mdx",
};

/**
 * Resolve the MDX filename for a section inside content/books/<bookId>/sections/.
 * Supports explicit `section.file`, `<id-without-sec->.mdx`, `<id>.mdx`, `<slug>.mdx`, or legacy slugs.
 */
export function resolveSectionMdxFilename(
  bookId: string,
  section: { id: string; slug: string; file?: string }
): string | null {
  if (section.file) {
    return section.file;
  }

  const sectionsDir = join("content/books", bookId, "sections");
  const strippedId = section.id.replace(/^sec-/, "");
  const candidates = [
    `${strippedId}.mdx`,
    `${section.id}.mdx`,
    `${section.slug}.mdx`,
    LEGACY_SLUG_TO_FILE[section.slug],
  ].filter((c): c is string => Boolean(c));

  for (const candidate of candidates) {
    if (existsSync(join(sectionsDir, candidate))) {
      return candidate;
    }
  }

  return null;
}

export interface PageManifest {
  id: string;
  sourcePage: string;
  order: number;
}

export interface SectionPagesManifest {
  sectionId: string;
  pages: PageManifest[];
}

/**
 * Extract BookPage components from MDX content
 * Returns array of pages in MDX order with their id, sourcePage, and order
 */
export async function extractPagesFromMdx(
  mdxPath: string
): Promise<PageManifest[]> {
  const content = readFileSync(mdxPath, "utf-8");

  // Use MDX compiler to get the compiled JS
  const result = await compile(content, {
    development: false,
    outputFormat: "function-body",
  });

  const code = String(result.value);

  // Extract BookPage components using regex
  // Matches _jsx(BookPage, { id: "p055", sourcePage: "۵۵", ... })
  // or _jsxs(BookPage, { id: "p055", sourcePage: "۵۵", ... })
  const pageRegex = /_jsx[s]?\(BookPage\s*,\s*\{([^}]+)\}/g;
  const pages: PageManifest[] = [];
  let order = 0;
  let match;

  while ((match = pageRegex.exec(code)) !== null) {
    const props = match[1];

    // Extract id and sourcePage
    const idMatch = props.match(/id\s*:\s*["']([^"']+)["']/);
    const sourcePageMatch = props.match(/sourcePage\s*:\s*["']([^"']+)["']/);

    if (idMatch) {
      pages.push({
        id: idMatch[1],
        sourcePage: sourcePageMatch ? sourcePageMatch[1] : "",
        order: order++,
      });
    }
  }

  return pages;
}

export interface PageSearchEntry {
  pageId: string;
  sourcePage: string;
  text: string;
}

function stripMdxToPlainText(raw: string): string {
  return raw
    // Remove footnote definitions like [^1]: ...
    .replace(/^\[\^[^\]]+\]:\s*/gm, "")
    // Remove inline footnote refs [^1]
    .replace(/\[\^[^\]]+\]/g, "")
    // Convert markdown images ![alt](url) -> alt
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    // Convert markdown links [text](url) -> text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    // Remove JSX/HTML tags
    .replace(/<[^>]+>/g, " ")
    // Remove markdown table separators |---|---|
    .replace(/^\s*\|?[\s:-]+\|[\s|:-]*$/gm, " ")
    // Replace pipe characters in tables with spaces
    .replace(/\|/g, " ")
    // Remove markdown formatting tokens (#, *, _, `, >)
    .replace(/^[#>\s]+/gm, "")
    .replace(/[*_`~]/g, "")
    // Collapse whitespace
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Extract searchable plain text per <BookPage> block from an MDX file.
 */
export function extractPageSearchEntries(mdxPath: string): PageSearchEntry[] {
  const content = readFileSync(mdxPath, "utf-8");
  const blockRegex = /<BookPage\s+([^>]*)>([\s\S]*?)<\/BookPage>/g;
  const entries: PageSearchEntry[] = [];
  let match;

  while ((match = blockRegex.exec(content)) !== null) {
    const attrs = match[1];
    const body = match[2];
    const idMatch = attrs.match(/id\s*=\s*["']([^"']+)["']/);
    const sourcePageMatch = attrs.match(/sourcePage\s*=\s*["']([^"']+)["']/);

    if (idMatch) {
      const text = stripMdxToPlainText(body);
      if (text) {
        entries.push({
          pageId: idMatch[1],
          sourcePage: sourcePageMatch ? sourcePageMatch[1] : "",
          text,
        });
      }
    }
  }

  return entries;
}

/**
 * Extract pages from all sections in a book directory
 */
export async function extractAllSectionPages(
  bookDir: string
): Promise<SectionPagesManifest[]> {
  const sectionsDir = join(bookDir, "sections");
  const manifests: SectionPagesManifest[] = [];

  // We'll need to know which sections exist - for now, we'll scan the sections directory
  // In practice, this should be driven by the book.json manifest
  const { readdirSync, statSync } = await import("fs");

  if (!statSync(sectionsDir).isDirectory()) {
    return manifests;
  }

  const files = readdirSync(sectionsDir).filter(f => f.endsWith(".mdx"));

  for (const file of files) {
    const sectionId = file.replace(".mdx", "");
    const mdxPath = join(sectionsDir, file);
    const pages = await extractPagesFromMdx(mdxPath);

    if (pages.length > 0) {
      manifests.push({ sectionId, pages });
    }
  }

  return manifests;
}