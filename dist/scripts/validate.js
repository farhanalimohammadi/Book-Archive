"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateCatalog = validateCatalog;
const fs_1 = require("fs");
const path_1 = require("path");
const glob_1 = require("glob");
const mdx_1 = require("@mdx-js/mdx");
const zod_1 = require("zod");
const gray_matter_1 = __importDefault(require("gray-matter"));
const extract_pages_1 = require("./extract-pages");
// ============================================================================
// Schemas
// ============================================================================
const BookManifestSchema = zod_1.z.object({
    schemaVersion: zod_1.z.number().int().positive(),
    id: zod_1.z.string().min(1),
    slug: zod_1.z.string().min(1),
    title: zod_1.z.string().min(1),
    authors: zod_1.z.array(zod_1.z.string()).min(1),
    translator: zod_1.z.string().optional(),
    sourceEdition: zod_1.z.string().optional(),
    description: zod_1.z.string().optional(),
    cover: zod_1.z.string().optional(),
    sections: zod_1.z.array(zod_1.z.object({
        id: zod_1.z.string().min(1),
        slug: zod_1.z.string().min(1),
        title: zod_1.z.string().min(1),
        kind: zod_1.z.enum(["preface", "chapter", "glossary"]),
        status: zod_1.z.enum(["planned", "in-progress", "complete"]),
        file: zod_1.z.string().min(1).optional(),
    })),
});
// ============================================================================
// Constants
// ============================================================================
const RESERVED_BOOK_SLUGS = new Set(["api", "settings"]);
function normalizeDigits(s) {
    return s.replace(/[۰-۹]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0x06f0 + 0x30));
}
function getLineFromPos(content, pos) {
    return content.slice(0, pos).split("\n").length;
}
// ============================================================================
// Validation Functions
// ============================================================================
function checkDuplicateBooks(books, errors) {
    const seenIds = new Map();
    const seenSlugs = new Map();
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
function checkReservedSlugs(books, errors) {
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
function checkDigitCollisions(books, errors) {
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
function checkDuplicateSections(book, errors) {
    const seenIds = new Map();
    const seenSlugs = new Map();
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
function checkUnsupportedStatus(book, errors) {
    const validStatuses = ["planned", "in-progress", "complete"];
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
function findMdxFile(bookId, section) {
    const filename = (0, extract_pages_1.resolveSectionMdxFilename)(bookId, section);
    if (!filename)
        return null;
    const path = (0, path_1.join)("content/books", bookId, "sections", filename);
    return (0, fs_1.existsSync)(path) ? path : null;
}
async function validateMdxContent(book, section, errors) {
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
    const content = (0, fs_1.readFileSync)(mdxPath, "utf-8");
    const { data: frontmatter, content: mdxContent } = (0, gray_matter_1.default)(content);
    // Check for content outside BookPage in readable sections
    if (section.status !== "planned") {
        // Use MDX compiler to get AST (validate syntax)
        await (0, mdx_1.compile)(mdxContent, {
            development: false,
            outputFormat: "function-body",
        });
        // Check for duplicate page IDs and extract pages
        const pageIdRegex = /<BookPage\s+id=["']([^"']+)["']/g;
        const pageIds = new Map();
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
        const refs = new Set();
        let refMatch;
        while ((refMatch = footnoteRefRegex.exec(mdxContent)) !== null) {
            refs.add(refMatch[1]);
        }
        const defs = new Set();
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
            if (imgPath.startsWith("/books/") && !(0, fs_1.existsSync)((0, path_1.join)("public", imgPath))) {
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
function checkMissingAssets(book, errors) {
    if (book.cover && !(0, fs_1.existsSync)((0, path_1.join)("public", book.cover))) {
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
async function validateCatalog(booksDir = "content/books") {
    const errors = [];
    // Discover all book.json manifests
    const manifestPaths = (0, glob_1.globSync)((0, path_1.join)(booksDir, "*/book.json"));
    if (manifestPaths.length === 0) {
        errors.push({
            code: "NO_BOOKS_FOUND",
            message: `No book manifests found in ${booksDir}`,
            file: booksDir,
        });
        return { valid: false, errors };
    }
    const books = [];
    // Parse and validate each manifest
    for (const manifestPath of manifestPaths) {
        try {
            const content = (0, fs_1.readFileSync)(manifestPath, "utf-8");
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
        }
        catch (e) {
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
