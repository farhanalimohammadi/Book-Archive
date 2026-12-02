#!/usr/bin/env tsx

import { readFileSync, writeFileSync, existsSync } from "fs";
import { join } from "path";
import { compile } from "@mdx-js/mdx";
import matter from "gray-matter";
import { resolveSectionMdxFilename } from "./extract-pages";

// ============================================================================
// Types
// ============================================================================

interface BookManifest {
  id: string;
  slug: string;
  sections: SectionManifest[];
}

interface SectionManifest {
  id: string;
  slug: string;
  status: "planned" | "in-progress" | "complete";
  file?: string;
}

// ============================================================================
// Helpers
// ============================================================================

function parseArgs(): { bookId: string; sectionId: string; page: number } | null {
  const args = process.argv.slice(2);
  let bookId = "";
  let sectionId = "";
  let page = 0;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--book" && args[i + 1]) bookId = args[++i];
    else if (args[i] === "--section" && args[i + 1]) sectionId = args[++i];
    else if (args[i] === "--page" && args[i + 1]) page = parseInt(args[++i], 10);
  }

  if (!bookId || !sectionId || !page) {
    return null;
  }

  return { bookId, sectionId, page };
}

function findBook(bookId: string): BookManifest | null {
  const path = join("content/books", bookId, "book.json");
  if (!existsSync(path)) return null;
  return JSON.parse(readFileSync(path, "utf-8"));
}

function findSectionFile(bookId: string, sectionId: string): string | null {
  const book = findBook(bookId);
  if (!book) return null;

  const section = book.sections.find((s) => s.id === sectionId);
  if (!section) return null;

  const filename = resolveSectionMdxFilename(bookId, section);
  if (!filename) return null;

  return join("content/books", bookId, "sections", filename);
}

async function checkDuplicatePageId(mdxPath: string, pageId: string): Promise<boolean> {
  const content = readFileSync(mdxPath, "utf-8");
  const { content: mdxContent } = matter(content);

  // Use MDX compiler to get AST and find BookPage elements
  try {
    const result = await compile(mdxContent, {
      development: false,
      outputFormat: "function-body",
    });

    // Simple check: look for the page ID in the compiled output
    const code = String(result.value);
    return code.includes(`id="${pageId}"`) || code.includes(`id='${pageId}'`);
  } catch {
    // Fallback to regex if compilation fails
    const pageIdRegex = new RegExp(`id=["']${pageId}["']`);
    return pageIdRegex.test(mdxContent);
  }
}

// ============================================================================
// Main
// ============================================================================

async function main() {
  const parsed = parseArgs();
  if (!parsed) {
    console.error("Usage: npm run content:new-page -- --book <book-id> --section <section-id> --page <number>");
    process.exit(1);
  }

  const { bookId, sectionId, page } = parsed;
  const pageId = `p${page}`;
  const sourcePage = page.toString();

  console.log(`📝 Adding page ${pageId} (source: ${sourcePage}) to ${bookId}/${sectionId}`);

  // Find the section file
  const mdxPath = findSectionFile(bookId, sectionId);
  if (!mdxPath) {
    console.error(`❌ Section not found: ${bookId}/${sectionId}`);
    process.exit(1);
  }

  if (!existsSync(mdxPath)) {
    console.error(`❌ MDX file does not exist: ${mdxPath}`);
    process.exit(1);
  }

  // Check if section is writable
  const book = findBook(bookId);
  if (!book) {
    console.error(`❌ Book not found: ${bookId}`);
    process.exit(1);
  }

  const section = book.sections.find((s) => s.id === sectionId);
  if (!section) {
    console.error(`❌ Section not found in manifest: ${sectionId}`);
    process.exit(1);
  }

  if (section.status === "planned") {
    console.error(`❌ Cannot add pages to planned section: ${sectionId}`);
    process.exit(1);
  }

  // Check for duplicate page ID
  const hasDuplicate = await checkDuplicatePageId(mdxPath, pageId);
  if (hasDuplicate) {
    console.error(`❌ Duplicate page ID: ${pageId} already exists in ${mdxPath}`);
    process.exit(1);
  }

  // Read current content
  const content = readFileSync(mdxPath, "utf-8");
  const { data: frontmatter, content: mdxContent } = matter(content);

  // Append new BookPage
  const newPage = `\n<BookPage id="${pageId}" sourcePage="${sourcePage}">\n\n\n</BookPage>\n`;
  const newContent = mdxContent.trimEnd() + newPage;

  // Write back with original frontmatter
  const output = `---\n${Object.entries(frontmatter).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join("\n")}\n---\n${newContent}`;
  writeFileSync(mdxPath, output, "utf-8");

  console.log(`✅ Added page ${pageId} to ${mdxPath}`);
}

main().catch((err) => {
  console.error("Unexpected error:", err);
  process.exit(1);
});