# Book Archive

A local-first Persian (`RTL`) book archive and digital reader built with **Next.js (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS**, and **MDX**.

Designed for comfortable long-form reading of structured books and technical translations, Book Archive combines static MDX book content with browser-local **IndexedDB** storage for notes, highlights, bookmarks, reading progress, and JSON backup/restore.

---

## Features

- **Persian RTL Reading Experience**: Self-hosted `Vazirmatn` font (`Regular`, `Medium`, `Bold`), warm light/dark themes, and customizable reading typography.
- **Structured MDX Books**: Books are defined via JSON manifests (`book.json`) and section `.mdx` files with custom components (`<BookPage>`, `<Callout>`, `<ImageWithCaption>`, `<TableWrapper>`, `<Footnote>`) and GitHub Flavored Markdown (`remark-gfm`).
- **Full-Text & Library Search**: Filter books by title/author on the home library page and search across all indexed book pages (`Ctrl+K` / `/`).
- **Local-First Study Tools (IndexedDB)**:
  - Per-page notes, text highlights with anchoring, and bookmarks
  - Automatic read-page tracking and scroll-position restoration
  - "Continue Reading" cards on the library home page
  - JSON export/import backup & restore from the Study Drawer
- **Keyboard Navigation**:
  - `J` / `K` — Next / previous page
  - `Ctrl+K` or `/` — Full-text content search
  - `D` — Toggle Study Drawer
  - `T` — Toggle light / dark theme
  - `?` — Show keyboard shortcuts help
- **Content Pipeline & Validation**: Built-in CLI scripts to validate book manifests, MDX syntax, page IDs, and media assets, and to regenerate the typed catalog and search index.

---

## Tech Stack

- **Framework**: Next.js `16.4.6` (App Router, Turbopack & Webpack MDX support)
- **UI**: React `19.3.0`, Tailwind CSS `4.3.3`
- **Language**: TypeScript `5`
- **Content & Validation**: `@mdx-js/mdx`, `next-mdx-remote`, `remark-gfm`, `gray-matter`, `zod`
- **Testing & Quality**: Vitest (`fake-indexeddb`), ESLint `9`

---

## Prerequisites

- **Node.js**: v20+ recommended (verified with Node.js `v22.23.3`)
- **npm**: Included with Node.js

---

## Getting Started

### 1. Clone the repository

```bash
git clone git@github.com:farhanalimohammadi/Book-Archive.git
cd Book-Archive
```

### 2. Install dependencies

```bash
npm install
```

> **Note:** `npm install` automatically triggers the `prepare` lifecycle script (`node dist/scripts/prepare.js`), which runs `npm run content:generate` to validate all book content and generate `src/lib/catalog.ts` and `src/lib/search-index.ts`.

### 3. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

> **Important:** Browser IndexedDB data (notes, highlights, bookmarks, and reading progress) is origin-bound (`http://localhost:3000`). Always use the same host and port during local development to preserve your reading data. See [docs/BACKUP.md](docs/BACKUP.md) for details.

### 4. Watch content changes (optional)

When actively editing `.mdx` files, `book.json` manifests, or book assets in `public/books/`, run the content watcher in a second terminal to automatically regenerate the catalog and search index:

```bash
npm run content:watch
```

### 5. Build for production

```bash
npm run build
npm run start
```

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Next.js development server on port `3000` |
| `npm run build` | Run `prepare` (content validation & generation) and build for production |
| `npm run start` | Start the production Next.js server |
| `npm run lint` | Run ESLint across the project |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm test` | Run the Vitest test suite (`vitest run`) |
| `npm run content:check` | Validate all `book.json` manifests, MDX sections, and image assets |
| `npm run content:generate` | Validate content and regenerate `src/lib/catalog.ts` and `src/lib/search-index.ts` |
| `npm run content:new-page -- --book <book-id> --section <section-id> --page <number>` | Append a new `<BookPage>` scaffold to an existing section MDX file |
| `npm run content:watch` | Watch `content/books/` and `public/books/` and regenerate on changes |
| `npm run compile:scripts` | Compile TypeScript CLI scripts in `scripts/` into `dist/scripts/` |

---

## Project Structure

```text
.
├── content/
│   └── books/
│       └── <book-id>/
│           ├── book.json           # Book metadata & ordered sections manifest
│           └── sections/*.mdx      # Section MDX files wrapped in <BookPage> blocks
├── public/
│   ├── books/<book-id>/            # Book cover.webp and figures/*.webp
│   └── fonts/                      # Self-hosted Vazirmatn woff2 fonts
├── scripts/                        # TypeScript content validation & generation scripts
├── dist/scripts/                   # Precompiled JS scripts used by npm lifecycle hooks
├── src/
│   ├── app/                        # Next.js App Router pages & layouts
│   ├── components/                 # Reader UI, Study Drawer, MDX & base UI components
│   └── lib/                        # Search, IndexedDB storage/backup, theme, and hooks
├── docs/
│   └── BACKUP.md                   # Backup & restore strategy for reading data vs. content
├── next.config.ts                  # Next.js Turbopack/Webpack MDX configuration
└── vitest.config.ts                # Vitest test configuration
```

---

## Adding or Updating Book Content

1. Create or update a book folder under `content/books/<book-id>/` with a `book.json` manifest and section files under `sections/*.mdx`.
2. Place cover (`cover.webp`) and figure images (`figures/*.webp`) under `public/books/<book-id>/`.
3. Validate and regenerate the catalog and search index:
   ```bash
   npm run content:check
   npm run content:generate
   ```
4. If you modify any `.ts` files inside `scripts/`, recompile them with:
   ```bash
   npm run compile:scripts
   ```

---

## Backup & Restore

Reading data (notes, highlights, bookmarks, read pages, reading position, and typography settings) is stored locally in the browser's IndexedDB and kept strictly separate from static book files in Git.

- To back up or migrate personal reading data, open any book section → **Study Drawer (`D`)** → **Settings** → **Export Data (JSON)** / **Import Data (JSON)**.
- Full documentation is available in [docs/BACKUP.md](docs/BACKUP.md).
