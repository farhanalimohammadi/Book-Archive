// Core types and fixture data for the Persian Book Reader
// This file now re-exports from the generated catalog

export {
  BOOKS,
  CATALOG,
  type BookManifest,
  type BookManifest as Book,
  type BookSection,
  type BookSection as Section,
  type Page,
  type PageManifest,
  getBookBySlug,
  getSectionBySlug,
  getPageById,
  validateBookSlug,
  validateSectionSlug,
  bookUrl,
  sectionUrl,
  sectionAnchorUrl,
} from "./catalog";