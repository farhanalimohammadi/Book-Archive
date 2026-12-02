# Backup & Restore Guide

## Overview

This document describes the backup and restore strategy for the Books Reader application. There are **two distinct types of data** that must be backed up separately:

## 1. Reading Data (IndexedDB)

**What it includes:**
- Notes (per page)
- Bookmarks (per page)
- Highlights (per page, Phase 7)
- Read pages tracking
- Reading position (scroll position per section)
- User settings (font size, line height, measure width, theme)

**Storage:** IndexedDB (browser-local)
**Backup format:** JSON file via Export/Import feature in Study Drawer → Settings tab

**How to backup:**
1. Open any book section
2. Open Study Drawer (toolbar → menu icon)
3. Go to Settings tab
4. Click "خروجی گرفتن داده‌ها (JSON)" 
5. Save the downloaded `.json` file

**How to restore:**
1. Open Study Drawer → Settings tab
2. Click "وارد کردن داده‌ها (JSON)"
3. Select your backup `.json` file
6. Review preview counts
7. Click "تأیید و وارد کردن"

**Important:** Reading data backups are **per-browser, per-origin**. They are tied to the browser profile and domain.

---

## 2. Content Data (Disk Files)

**What it includes:**
- Book manifests (`content/books/*/book.json`)
- Section MDX files (`content/books/*/sections/*.mdx`)
- Cover images (`public/books/*/cover.webp`)
- Figure images (`public/books/*/figures/*.webp`)
- Fonts (if self-hosted)

**Storage:** File system (git-tracked or manual copy)
**Backup method:** Standard file backup (git, rsync, zip, cloud sync, etc.)

**How to backup:**
```bash
# Using git (recommended)
git add content/books public/books
git commit -m "Backup content"
git push

# Or manual copy
cp -r content/books public/books /backup/location/
```

**How to restore:**
```bash
# From git
git checkout content/books public/books

# Or manual copy
cp -r /backup/location/books content/
cp -r /backup/location/books public/
```

---

## Fixed Local Development URL

**Development URL:** `http://localhost:3000`

**Why it matters:**
- IndexedDB is **origin-bound** (protocol + hostname + port)
- Changing the port (e.g., 3000 → 3001) creates a **new IndexedDB origin**
- Reading data will not be accessible at the new URL

**Recommendations:**
1. Always use `http://localhost:3000` for development
2. If you must change ports, export/import reading data first
3. For team development, agree on a fixed port in `package.json`:
   ```json
   "dev": "next dev -p 3000"
   ```

---

## Backup Separation Principle

**NEVER mix the two backup types:**

| ❌ Don't | ✅ Do |
|----------|-------|
| Put `content/` files in JSON export | Keep reading data (IndexedDB) and content (files) separate |
| Put JSON export in git repo | Export reading data to separate `.json` file |
| Expect content backup to restore reading progress | Use Export/Import for reading data |

**Why separation matters:**
- Content (books, images) is **static**, version-controlled, shareable
- Reading data is **dynamic**, personal, private, browser-specific
- Mixing them breaks git history and exposes private data

---

## Data Persistence Guarantees

| Data Type | Survives Browser Close | Survives Browser Restart | Survives OS Reinstall | Survives Browser Profile Reset |
|-----------|------------------------|--------------------------|----------------------|-------------------------------|
| IndexedDB (Reading Data) | ✅ | ✅ | ❌ | ❌ |
| localStorage (Legacy) | ✅ | ✅ | ❌ | ❌ |
| Content Files (Disk) | ✅ | ✅ | ✅ | ✅ |
| Git Repository | ✅ | ✅ | ✅ | ✅ |

**To survive OS reinstall or browser profile reset:**
1. Export reading data (JSON) before reset
2. Keep content files in git
3. Restore both after reset

---

## Cross-Device Sync

**Current status:** Not implemented (Phase 5 is local-only)

**Future considerations:**
- Export/Import enables manual sync
- Future Phase could add cloud sync (WebDAV, custom server, etc.)
- Conflict resolution: last-write-wins by `updatedAt` timestamp

---

## Troubleshooting

### "Export failed"
- Check browser console for errors
- Ensure IndexedDB is not corrupted (try clearing and re-importing)
- Check available storage quota

### "Import failed"
- Verify file is valid JSON
- Check version compatibility (current: v1)
- Ensure file is from compatible app version

### "Settings not persisting"
- Check IndexedDB permissions
- Clear browser data for the origin and re-import
- Check browser console for QuotaExceededError

### "Reading position not restoring"
- Ensure `saveReadingPosition` is called on scroll (debounced)
- Check `getReadingPosition` is called on page load
- Verify IndexedDB `readingPosition` store has data

---

## Development Workflow

```bash
# 1. Start dev server (fixed port)
npm run dev

# 2. Make changes to content
# Edit content/books/building-microservices/sections/chapter-03.mdx

# 3. Test reading features
# Open http://localhost:3000/ساخت-میکروسرویس‌ها/۳
# Add notes, bookmarks, change settings

# 4. Backup reading data
# Study Drawer → Settings → "خروجی گرفتن داده‌ها (JSON)"

# 5. Backup content
git add content/ public/
git commit -m "Content update"
git push

# 6. Deploy
# Build: npm run build
# Deploy .next/ and public/ to hosting
```

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0 | 2026-11-26 | Initial backup format (Phase 5) |

---

## Support

For issues with backup/restore:
1. Check browser console for errors
2. Verify browser supports IndexedDB (all modern browsers)
3. Try exporting, clearing browser data, then importing
3. Report issues with browser version, OS, and error messages