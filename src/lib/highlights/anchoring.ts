import type { Highlight } from "@/lib/storage/api";

export interface CapturedAnchor {
  pageId: string;
  quote: string;
  startOffset: number;
  endOffset: number;
  beforeContext: string;
  afterContext: string;
}

export interface TextAnchorTarget {
  quote: string;
  startOffset: number;
  endOffset: number;
  beforeContext: string;
  afterContext: string;
}

const CONTEXT_LENGTH = 32;

/**
 * Pure algorithm to resolve exact [start, end] offsets of a highlight within fullText.
 * 1. Tries exact [startOffset, endOffset] match against quote.
 * 2. Falls back to contextual match using beforeContext + quote + afterContext.
 * 3. Falls back to quote match closest to startOffset.
 */
export function resolveTextOffsets(
  fullText: string,
  target: TextAnchorTarget
): { start: number; end: number } | null {
  const { quote, startOffset, endOffset, beforeContext, afterContext } = target;
  if (!quote) return null;

  // 1. Exact offset match
  if (
    startOffset >= 0 &&
    endOffset <= fullText.length &&
    fullText.slice(startOffset, endOffset) === quote
  ) {
    return { start: startOffset, end: endOffset };
  }

  // 2. Context-assisted match
  if (beforeContext || afterContext) {
    const pattern = `${beforeContext}${quote}${afterContext}`;
    const idx = fullText.indexOf(pattern);
    if (idx !== -1) {
      const start = idx + beforeContext.length;
      return { start, end: start + quote.length };
    }
  }

  // 3. Closest quote occurrence to original startOffset
  let bestIndex = -1;
  let bestDistance = Infinity;
  let searchFrom = 0;

  while (searchFrom <= fullText.length - quote.length) {
    const idx = fullText.indexOf(quote, searchFrom);
    if (idx === -1) break;
    const distance = Math.abs(idx - startOffset);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestIndex = idx;
    }
    searchFrom = idx + 1;
  }

  if (bestIndex !== -1) {
    return { start: bestIndex, end: bestIndex + quote.length };
  }

  return null;
}

function getTextNodes(root: Element): Text[] {
  const nodes: Text[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let current = walker.nextNode();
  while (current) {
    if (current.nodeType === Node.TEXT_NODE && current.textContent && current.textContent.length > 0) {
      nodes.push(current as Text);
    }
    current = walker.nextNode();
  }
  return nodes;
}

function getOffsetInRoot(root: Element, targetNode: Node, targetOffset: number): number | null {
  const textNodes = getTextNodes(root);
  let total = 0;

  for (const node of textNodes) {
    if (node === targetNode) {
      return total + targetOffset;
    }
    total += node.textContent?.length ?? 0;
  }

  // Handle when selection boundary is on an Element node rather than a Text node
  if (targetNode.nodeType === Node.ELEMENT_NODE) {
    const range = document.createRange();
    range.selectNodeContents(root);
    range.setEnd(targetNode, targetOffset);
    return range.toString().length;
  }

  return null;
}

/**
 * Captures a deterministic text anchor from a browser Selection Range inside a [data-page-id] section.
 */
export function captureSelectionAnchor(range: Range): CapturedAnchor | null {
  if (range.collapsed) return null;

  const rawText = range.toString();
  const quote = rawText.trim();
  if (!quote) return null;

  const startEl =
    range.startContainer.nodeType === Node.ELEMENT_NODE
      ? (range.startContainer as Element)
      : range.startContainer.parentElement;
  const endEl =
    range.endContainer.nodeType === Node.ELEMENT_NODE
      ? (range.endContainer as Element)
      : range.endContainer.parentElement;

  const startPage = startEl?.closest("[data-page-id]");
  const endPage = endEl?.closest("[data-page-id]");
  if (!startPage || !endPage || startPage !== endPage) return null;

  const pageId = startPage.getAttribute("data-page-id");
  if (!pageId) return null;

  const contentRoot = startPage.querySelector(".prose-content") || startPage;

  const rawStart = getOffsetInRoot(contentRoot, range.startContainer, range.startOffset);
  const rawEnd = getOffsetInRoot(contentRoot, range.endContainer, range.endOffset);
  if (rawStart === null || rawEnd === null || rawEnd <= rawStart) return null;

  const fullText = contentRoot.textContent || "";
  const leadingTrim = rawText.length - rawText.trimStart().length;
  const trailingTrim = rawText.length - rawText.trimEnd().length;
  const startOffset = rawStart + leadingTrim;
  const endOffset = rawEnd - trailingTrim;
  if (endOffset <= startOffset) return null;

  const beforeContext = fullText.slice(Math.max(0, startOffset - CONTEXT_LENGTH), startOffset);
  const afterContext = fullText.slice(endOffset, Math.min(fullText.length, endOffset + CONTEXT_LENGTH));

  return {
    pageId,
    quote: fullText.slice(startOffset, endOffset),
    startOffset,
    endOffset,
    beforeContext,
    afterContext,
  };
}

/**
 * Removes all rendered <mark data-highlight-id> elements inside a container without losing text.
 */
export function clearHighlightsFromContainer(container: Element): void {
  const marks = container.querySelectorAll("mark[data-highlight-id]");
  marks.forEach((mark) => {
    const parent = mark.parentNode;
    if (!parent) return;
    while (mark.firstChild) {
      parent.insertBefore(mark.firstChild, mark);
    }
    parent.removeChild(mark);
    parent.normalize();
  });
}

/**
 * Applies a list of Highlight records to a page's .prose-content container.
 */
export function applyHighlightsToContainer(container: Element, highlights: Highlight[]): void {
  const contentRoot = container.querySelector(".prose-content") || container;
  clearHighlightsFromContainer(contentRoot);

  if (highlights.length === 0) return;

  const fullText = contentRoot.textContent || "";

  // Sort by startOffset ascending so DOM wrapping stays predictable
  const resolvedList = highlights
    .map((h) => ({ highlight: h, range: resolveTextOffsets(fullText, h) }))
    .filter((item): item is { highlight: Highlight; range: { start: number; end: number } } => item.range !== null)
    .sort((a, b) => a.range.start - b.range.start);

  for (const { highlight, range } of resolvedList) {
    wrapRangeInTextNodes(contentRoot, range.start, range.end, highlight);
  }
}

function wrapRangeInTextNodes(
  root: Element,
  startOffset: number,
  endOffset: number,
  highlight: Highlight
): void {
  const textNodes = getTextNodes(root);
  let cursor = 0;

  for (const node of textNodes) {
    const text = node.textContent || "";
    const nodeStart = cursor;
    const nodeEnd = cursor + text.length;
    cursor = nodeEnd;

    if (nodeEnd <= startOffset || nodeStart >= endOffset) continue;

    // Skip if already wrapped inside another highlight mark
    if (node.parentElement?.closest("mark[data-highlight-id]")) continue;

    const localStart = Math.max(0, startOffset - nodeStart);
    const localEnd = Math.min(text.length, endOffset - nodeStart);
    if (localEnd <= localStart) continue;

    let targetNode: Text = node;
    if (localStart > 0) {
      targetNode = targetNode.splitText(localStart);
    }
    if (localEnd - localStart < (targetNode.textContent?.length ?? 0)) {
      targetNode.splitText(localEnd - localStart);
    }

    const mark = document.createElement("mark");
    mark.setAttribute("data-highlight-id", highlight.id);
    mark.className = "reader-highlight";
    mark.style.setProperty("--highlight-color", highlight.color);
    mark.title = "برای تغییر رنگ یا حذف کلیک کنید";

    targetNode.parentNode?.insertBefore(mark, targetNode);
    mark.appendChild(targetNode);
  }
}
