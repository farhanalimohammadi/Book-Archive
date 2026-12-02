import { describe, it, expect } from 'vitest';
import {
  CATALOG,
  validateBookSlug,
  validateSectionSlug,
  bookUrl,
  sectionUrl,
  sectionAnchorUrl,
  getBookBySlug,
  getSectionBySlug,
  getPageById,
} from './books';

describe('Book catalog', () => {
  it('has exactly one book with correct slug', () => {
    expect(CATALOG.books).toHaveLength(1);
    expect(CATALOG.books[0].slug).toBe('اسم-کتاب');
  });

  it('book has three sections in correct order', () => {
    const sections = CATALOG.books[0].sections;
    expect(sections).toHaveLength(3);
    expect(sections[0].slug).toBe('مقدمه');
    expect(sections[1].slug).toBe('۳');
    expect(sections[2].slug).toBe('دیکشنری');
  });

  it('chapter three section has correct metadata', () => {
    const chapterThree = CATALOG.books[0].sections[1];
    expect(chapterThree.id).toBe('sec-chapter-03');
    expect(chapterThree.title).toBe('فصل سوم');
    expect(chapterThree.kind).toBe('chapter');
    expect(chapterThree.status).toBe('complete');
    expect(chapterThree.mdx).toBeDefined();
  });
});

describe('validateBookSlug', () => {
  it('accepts valid slug', () => {
    expect(validateBookSlug('اسم-کتاب')).toEqual({ valid: true });
    expect(validateBookSlug('valid-slug')).toEqual({ valid: true });
  });

  it('rejects empty slug', () => {
    expect(validateBookSlug('')).toEqual({ valid: false, reason: 'empty or contains separator' });
  });

  it('rejects slug with path separator', () => {
    expect(validateBookSlug('a/b')).toEqual({ valid: false, reason: 'empty or contains separator' });
  });

  it('rejects reserved slugs', () => {
    expect(validateBookSlug('api')).toEqual({ valid: false, reason: 'reserved' });
    expect(validateBookSlug('settings')).toEqual({ valid: false, reason: 'reserved' });
  });

  it('accepts standalone Persian digit slug (no collision with catalog book)', () => {
    // Catalog book slug is "اسم-کتاب", so "۳" has no digit-form collision at book level
    expect(validateBookSlug('۳')).toEqual({ valid: true });
    expect(validateBookSlug('3')).toEqual({ valid: true });
  });
});

describe('validateSectionSlug', () => {
  it('accepts valid section slug within book', () => {
    expect(validateSectionSlug('اسم-کتاب', 'مقدمه')).toEqual({ valid: true });
    expect(validateSectionSlug('اسم-کتاب', '۳')).toEqual({ valid: true });
    expect(validateSectionSlug('اسم-کتاب', 'دیکشنری')).toEqual({ valid: true });
  });

  it('rejects empty slug', () => {
    expect(validateSectionSlug('اسم-کتاب', '')).toEqual({ valid: false, reason: 'empty or contains separator' });
  });

  it('rejects slug with path separator', () => {
    expect(validateSectionSlug('اسم-کتاب', 'a/b')).toEqual({ valid: false, reason: 'empty or contains separator' });
  });

  it('rejects unknown book', () => {
    expect(validateSectionSlug('unknown-book', 'مقدمه')).toEqual({ valid: false, reason: 'book not found' });
  });

  it('rejects digit-form collision within book', () => {
    // "۳" is canonical, "3" would collide
    expect(validateSectionSlug('اسم-کتاب', '3')).toEqual({ valid: false, reason: 'digit-form collision' });
  });
});

describe('URL construction', () => {
  it('bookUrl encodes slug once', () => {
    expect(bookUrl('اسم-کتاب')).toBe('/%D8%A7%D8%B3%D9%85-%DA%A9%D8%AA%D8%A7%D8%A8');
    expect(bookUrl('simple')).toBe('/simple');
  });

  it('sectionUrl encodes both segments once', () => {
    expect(sectionUrl('اسم-کتاب', 'مقدمه')).toBe(
      '/%D8%A7%D8%B3%D9%85-%DA%A9%D8%AA%D8%A7%D8%A8/%D9%85%D9%82%D8%AF%D9%85%D9%87'
    );
    expect(sectionUrl('اسم-کتاب', '۳')).toBe(
      '/%D8%A7%D8%B3%D9%85-%DA%A9%D8%AA%D8%A7%D8%A8/%DB%B3'
    );
  });

  it('sectionAnchorUrl adds page anchor', () => {
    expect(sectionAnchorUrl('اسم-کتاب', '۳', 'p057')).toBe(
      '/%D8%A7%D8%B3%D9%85-%DA%A9%D8%AA%D8%A7%D8%A8/%DB%B3#page-p057'
    );
  });

  it('does not double-encode', () => {
    // If we passed an already-encoded string, it would double-encode.
    // Our functions take raw slugs and encode once.
    const url = sectionUrl('اسم-کتاب', 'مقدمه');
    expect(url).not.toContain('%25'); // no double-encoded %
  });
});

describe('Lookup helpers', () => {
  it('getBookBySlug finds book by exact slug', () => {
    const book = getBookBySlug('اسم-کتاب');
    expect(book).toBeDefined();
    expect(book?.title).toBe('اسم کتاب');
  });

  it('getBookBySlug returns undefined for unknown slug', () => {
    expect(getBookBySlug('unknown')).toBeUndefined();
  });

  it('getSectionBySlug finds section within book', () => {
    const section = getSectionBySlug('اسم-کتاب', '۳');
    expect(section).toBeDefined();
    expect(section?.title).toBe('فصل سوم');
  });

  it('getSectionBySlug returns undefined for unknown section', () => {
    expect(getSectionBySlug('اسم-کتاب', 'unknown')).toBeUndefined();
  });

  it('getSectionBySlug returns undefined for unknown book', () => {
    expect(getSectionBySlug('unknown', 'مقدمه')).toBeUndefined();
  });

  it('getPageById returns undefined (pages are in MDX, not catalog)', () => {
    const section = getSectionBySlug('اسم-کتاب', '۳')!;
    const page = getPageById(section, 'p057');
    expect(page).toBeUndefined();
  });
});