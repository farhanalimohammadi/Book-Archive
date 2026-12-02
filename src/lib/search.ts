import { SEARCH_INDEX, type SearchDocument } from "./search-index";

export interface SearchSnippet {
  before: string;
  match: string;
  after: string;
}

export interface SearchResult {
  doc: SearchDocument;
  score: number;
  snippet: SearchSnippet;
}

export interface SearchOptions {
  bookSlug?: string;
  limit?: number;
}

/**
 * Normalizes Persian/Arabic text for consistent full-text matching:
 * - Arabic Yeh/Kaf -> Persian ی / ک
 * - Removes Arabic diacritics (harakat) and tatweel
 * - Normalizes ZWNJ/whitespace
 * - Converts Persian/Arabic digits to ASCII
 */
export function normalizePersianText(input: string): string {
  return input
    .replace(/[\u064A\u0649\u06CC]/g, "ی")
    .replace(/[\u0643\u06AA]/g, "ک")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[۰-۹]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0x06f0 + 0x30))
    .replace(/[٠-٩]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0x0660 + 0x30))
    .replace(/\u200c/g, " ")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function buildSnippet(text: string, query: string): SearchSnippet {
  const normText = normalizePersianText(text);
  const normQuery = normalizePersianText(query);
  const tokens = normQuery.split(" ").filter(Boolean);

  let matchIndex = normText.indexOf(normQuery);
  let matchLength = normQuery.length;

  if (matchIndex === -1 && tokens.length > 0) {
    for (const token of tokens) {
      const idx = normText.indexOf(token);
      if (idx !== -1) {
        matchIndex = idx;
        matchLength = token.length;
        break;
      }
    }
  }

  if (matchIndex === -1) {
    const preview = text.slice(0, 120);
    return {
      before: preview + (text.length > 120 ? "…" : ""),
      match: "",
      after: "",
    };
  }

  // Approximate index in original text (safe fallback when lengths differ slightly)
  const approxIdx = Math.min(text.length, Math.max(0, matchIndex));
  const start = Math.max(0, approxIdx - 45);
  const end = Math.min(text.length, approxIdx + matchLength + 65);

  const beforePrefix = start > 0 ? "…" : "";
  const afterSuffix = end < text.length ? "…" : "";

  return {
    before: beforePrefix + text.slice(start, approxIdx),
    match: text.slice(approxIdx, Math.min(text.length, approxIdx + matchLength)),
    after: text.slice(Math.min(text.length, approxIdx + matchLength), end) + afterSuffix,
  };
}

export function searchContent(
  query: string,
  options: SearchOptions = {},
  documents: readonly SearchDocument[] = SEARCH_INDEX
): SearchResult[] {
  const normQuery = normalizePersianText(query);
  if (!normQuery) return [];

  const tokens = normQuery.split(" ").filter(Boolean);
  const { bookSlug, limit = 25 } = options;

  const candidates = bookSlug
    ? documents.filter((d) => d.bookSlug === bookSlug)
    : documents;

  const results: SearchResult[] = [];

  for (const doc of candidates) {
    const normTitle = normalizePersianText(`${doc.bookTitle} ${doc.sectionTitle}`);
    const normBody = normalizePersianText(doc.text);

    let score = 0;

    if (normBody.includes(normQuery)) {
      score += 10;
    }
    if (normTitle.includes(normQuery)) {
      score += 6;
    }

    let matchedTokens = 0;
    for (const token of tokens) {
      const inBody = normBody.includes(token);
      const inTitle = normTitle.includes(token);
      if (inBody) score += 2;
      if (inTitle) score += 3;
      if (inBody || inTitle) matchedTokens++;
    }

    if (matchedTokens === tokens.length && tokens.length > 1) {
      score += 4;
    }

    if (score > 0) {
      results.push({
        doc,
        score,
        snippet: buildSnippet(doc.text, query),
      });
    }
  }

  results.sort((a, b) => b.score - a.score);
  return results.slice(0, limit);
}
