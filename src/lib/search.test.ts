import { describe, it, expect } from "vitest";
import { normalizePersianText, searchContent } from "./search";
import type { SearchDocument } from "./search-index";

const mockDocs: SearchDocument[] = [
  {
    bookId: "book-1",
    bookSlug: "اسم-کتاب",
    bookTitle: "اسم کتاب",
    sectionId: "sec-chapter-03",
    sectionSlug: "۳",
    sectionTitle: "فصل سوم",
    pageId: "p056",
    sourcePage: "۵۶",
    text: "محتوای صفحه ۵۶ فصل سوم. این صفحه یک جدول و یک تصویر محلی با شرح دارد. نمونه نمودار",
  },
  {
    bookId: "book-2",
    bookSlug: "کتاب-دوم",
    bookTitle: "کتاب دوم",
    sectionId: "sec-1",
    sectionSlug: "۱",
    sectionTitle: "فصل اول",
    pageId: "p001",
    sourcePage: "۱",
    text: "این کتاب درباره معماری نرم‌افزار و الگوریتم‌ها است.",
  },
];

describe("normalizePersianText", () => {
  it("normalizes Arabic yeh/kaf and Persian digits", () => {
    expect(normalizePersianText("كتاب يک ۵۶")).toBe("کتاب یک 56");
  });
});

describe("searchContent", () => {
  it("finds matching page with snippet and normalizes Arabic characters", () => {
    const results = searchContent("نمودار", {}, mockDocs);
    expect(results).toHaveLength(1);
    expect(results[0].doc.pageId).toBe("p056");
    expect(results[0].snippet.match).toBe("نمودار");
  });

  it("filters by bookSlug when provided", () => {
    const results = searchContent("فصل", { bookSlug: "کتاب-دوم" }, mockDocs);
    expect(results).toHaveLength(1);
    expect(results[0].doc.bookId).toBe("book-2");
  });

  it("returns empty array for empty or non-matching query", () => {
    expect(searchContent("   ", {}, mockDocs)).toEqual([]);
    expect(searchContent("عبارت ناموجود", {}, mockDocs)).toEqual([]);
  });

  it("indexes and searches Building Microservices Chapter 1, Chapter 2, and Chapter 3 pages", () => {
    const ch1 = searchContent("استقرار مستقل", { bookSlug: "ساخت-میکروسرویس‌ها" });
    expect(ch1.length).toBeGreaterThan(0);
    expect(ch1[0].doc.bookId).toBe("building-microservices");

    const ch2 = searchContent("طوفان رویداد", { bookSlug: "ساخت-میکروسرویس‌ها" });
    expect(ch2.length).toBeGreaterThan(0);
    expect(ch2[0].doc.sectionId).toBe("sec-chapter-02");

    const ch3 = searchContent("انجیر خفه‌کننده", { bookSlug: "ساخت-میکروسرویس‌ها" });
    expect(ch3.length).toBeGreaterThan(0);
    expect(ch3[0].doc.sectionId).toBe("sec-chapter-03");
  });
});
