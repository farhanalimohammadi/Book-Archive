import { describe, it, expect } from "vitest";
import { resolveTextOffsets } from "./anchoring";

describe("resolveTextOffsets", () => {
  const sampleText =
    "این یک متن نمونه برای آزمایش سیستم هایلایت در کتاب‌خوان فارسی است. عبارت هدف در اینجا قرار دارد و دوباره عبارت هدف تکرار می‌شود.";

  it("resolves exact offset match", () => {
    const quote = "سیستم هایلایت";
    const idx = sampleText.indexOf(quote);
    const resolved = resolveTextOffsets(sampleText, {
      quote,
      startOffset: idx,
      endOffset: idx + quote.length,
      beforeContext: "",
      afterContext: "",
    });
    expect(resolved).toEqual({ start: idx, end: idx + quote.length });
  });

  it("falls back to contextual match when offsets shift", () => {
    const quote = "عبارت هدف";
    const firstIdx = sampleText.indexOf(quote);
    const secondIdx = sampleText.indexOf(quote, firstIdx + 1);
    const beforeContext = sampleText.slice(secondIdx - 10, secondIdx);
    const afterContext = sampleText.slice(secondIdx + quote.length, secondIdx + quote.length + 10);

    const resolved = resolveTextOffsets(sampleText, {
      quote,
      startOffset: 0, // shifted
      endOffset: 9,
      beforeContext,
      afterContext,
    });
    expect(resolved).toEqual({ start: secondIdx, end: secondIdx + quote.length });
  });

  it("falls back to closest quote occurrence when context is unavailable", () => {
    const quote = "عبارت هدف";
    const firstIdx = sampleText.indexOf(quote);
    const secondIdx = sampleText.indexOf(quote, firstIdx + 1);

    const resolved = resolveTextOffsets(sampleText, {
      quote,
      startOffset: secondIdx - 2,
      endOffset: secondIdx + quote.length - 2,
      beforeContext: "متن ناموجود",
      afterContext: "متن ناموجود",
    });
    expect(resolved).toEqual({ start: secondIdx, end: secondIdx + quote.length });
  });

  it("returns null when quote does not exist", () => {
    const resolved = resolveTextOffsets(sampleText, {
      quote: "عبارت غیرموجود",
      startOffset: 0,
      endOffset: 10,
      beforeContext: "",
      afterContext: "",
    });
    expect(resolved).toBeNull();
  });
});
