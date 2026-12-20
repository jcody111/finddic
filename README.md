# LEXORA

> **Collect words. Keep learning.**

A modern, minimal, mobile-first, local-first vocabulary collection and learning application. Save English words and phrases you encounter while reading books, PDFs, articles, listening to podcasts or music, and watching videos — while preserving the original sentence, page number, and source.

---

## Architecture & Monorepo Structure

LEXORA uses a **pnpm workspaces** monorepo designed so all domain logic, types, validation, repository contracts, design tokens, and translations can be shared unchanged between the Next.js web app and a future native React Native + Expo mobile app (Android & iOS).

```text
lexora/
├── apps/
│   └── web/                    # Next.js (App Router) + React + TS + Tailwind + Dexie
│       ├── public/
│       │   └── pdf.worker.min.mjs  # Local offline PDF.js worker
│       └── src/
│           ├── app/            # Routes: /dashboard, /collections, /collections/[id],
│           │                   #         /vocabulary, /words/[id], /reader, /editor,
│           │                   #         /profile, /settings
│           ├── components/     # UI primitives, AppShell, QuickAdd, Search, Reader, Editor
│           ├── lib/            # Dexie DB schema, repository adapter, file helpers
│           └── store/          # Zustand client store
│
├── packages/
│   ├── types/                  # Shared platform-independent TypeScript domain models
│   ├── utils/                  # Normalization, ID generation, sentence extraction, CSV export
│   ├── validation/             # Shared Zod validation schemas (words, collections, backups)
│   ├── database/               # Platform-independent repository interfaces
│   ├── core/                   # LexoraService business logic, filtering, search, seed, tests
│   ├── i18n/                   # Shared English (LTR) & Persian (RTL) dictionaries
│   └── design-tokens/          # Shared colors, spacing, radii, typography, status tokens
│
├── package.json
├── pnpm-workspace.yaml
├── tsconfig.base.json
└── README.md
```

### Cross-Platform Compatibility Rules
- None of the `packages/*` packages import React, Next.js, DOM APIs, or browser-only globals.
- Business logic (`@lexora/core`) depends strictly on repository interfaces from `@lexora/database`.
- Normalized terms (`normalizedTerm`) prevent duplicate word records while preserving original spelling and capitalization, allowing one word to belong to multiple collections and multiple sources.
- Fonts (`Inter` and `Vazirmatn`) and the PDF.js worker are bundled locally for full offline-first behavior.

---

## Technology Stack

### Web Application (`apps/web`)
- **Framework:** Next.js 15 (App Router), React 19, TypeScript (strict)
- **Styling:** Tailwind CSS v4, custom Linear/Notion/Raycast-inspired tokens
- **Icons & Motion:** Lucide React, Framer Motion
- **State & Persistence:** Zustand, Dexie.js (IndexedDB)
- **Validation:** Zod (`@lexora/validation`)
- **Themes & i18n:** `next-themes` (Light / Dark / System), `next-intl` (English LTR / Persian RTL)
- **Reading & Writing Tools:** `pdfjs-dist` (local PDF reader with selectable text layer, search, and page tracking), `@tiptap/react` (rich text editor with sentence capture)
- **Fonts:** `@fontsource/inter`, `@fontsource/vazirmatn`

---

## Implemented Features (Phase 1 – Phase 5 Foundation)

- **Dashboard (`/dashboard`):** Greeting, word/collection/weekly/known counters, compact Daily Review & Goal card (due count, streak, progress bar), 7-day activity summary, recent collections & words, quick links to Reader & Editor.
- **Review & Flashcards (`/review`):** Spaced repetition powered by a pure platform-independent SM-2 scheduler (`@lexora/core/srs`). Collection filtering, optional original sentence hint, audio pronunciation (Web Speech API), keyboard shortcuts (`Space` flip, `1`–`4` rate, `A` listen), live interval previews (`Again`, `Hard`, `Good`, `Easy`), daily goal & consecutive streak tracking, retention rate, and practice-all mode.
- **Quick Add Modal:** Available everywhere (desktop sidebar, mobile central `+` button). Only the word/phrase is required; live normalized duplicate detection prevents duplicates and attaches new collections, sources, or context sentences to the existing word.
- **Collections (`/collections`, `/collections/[id]`):** Create, edit, delete, search, filter by source type, sort, progress bars, color accents, tags.
- **Vocabulary (`/vocabulary`, `/words/[id]`):** Full CRUD, audio pronunciation button, next scheduled review indicator, status switcher (`New`, `Learning`, `Known`), multi-collection assignment, multi-source context preservation (original sentence & page number), search, filter, sort.
- **Sources (`/sources`):** Dedicated CRUD management for books, PDFs, articles, podcasts, videos, websites, and manual sources with linked word counts and direct jump links.
- **PDF Reader (`/reader`):** Upload & store PDFs locally in IndexedDB, page navigation, zoom, full-document text search, real selectable text layer, capture highlighted word + surrounding sentence + exact page number, manual capture fallback for scanned PDFs.
- **Text Editor (`/editor`):** Tiptap-based editor with local auto-save, document list, document types, source linking, formatting toolbar, instant word + sentence capture, and **offline automatic vocabulary extraction** (`extractVocabularyCandidates` in `@lexora/core`).
- **Global Search (`Ctrl/Cmd + K`):** Fast search across words, collections, sources, and documents.
- **Personal Profile (`/profile`):** Local-only profile (no authentication required) with display name, bio, avatar & cover upload/URL, and learning stats.
- **Settings (`/settings`):** Light/Dark/System theme, English (LTR) / Persian (RTL) interface switching independent of vocabulary language, daily review goal (`5`–`50` cards/day), CSV export, **Anki TSV export**, **Printable PDF study sheet**, JSON backup/import (merge or replace), and reset local data.
- **Extension Contracts:** Platform-independent `ISyncAdapter` (`@lexora/database/sync`) for future cloud sync and `IAiVocabularyProvider` (`@lexora/core/ai-provider`) for optional AI definitions/examples.
- **Native Mobile App (`apps/mobile`):** Real React Native + Expo + `expo-sqlite` app with 5-item bottom navigation (`Home`, `Collections`, central `+` Quick Add, `Vocabulary`, `Profile`), SM-2 `ReviewScreen`, light/dark themes, English/Persian switcher, and EAS Build AAB configuration (`eas.json`).

---

## Getting Started

### Prerequisites
- Node.js `>= 20`
- pnpm `>= 10` (`npm install -g pnpm@10`)

### Install & Run
```bash
pnpm install
pnpm dev
```
Open `http://localhost:3000` (redirects to `/dashboard`).

### Quality Checks
```bash
pnpm typecheck     # Strict TypeScript across all packages & web app
pnpm test          # Vitest unit tests in @lexora/utils and @lexora/core
pnpm build         # Production Next.js build
```

---

## Local Data Storage

All data stays locally in the user's browser via **IndexedDB (`lexora_db`)** managed by Dexie:
- `words` (unique index on `normalizedTerm`)
- `collections`
- `wordCollections` (many-to-many join table)
- `sources`
- `wordSources` (many-to-many join table with `originalSentence` & `pageNumber`)
- `documents` (HTML + plainText kept independent of Tiptap)
- `profile`
- `metadata` (tracks first-launch starter seed state)
- `files` (local PDF `ArrayBuffer` blobs)

---

## Future Mobile Application (`apps/mobile` — React Native + Expo)

The shared monorepo is prepared for adding a real native mobile app (not a WebView wrapper):

1. **Scaffold Expo app:**
   ```bash
   mkdir -p apps/mobile
   cd apps/mobile
   npx create-expo-app@latest . --template tabs
   ```
2. **Reuse shared packages** inside `apps/mobile/package.json`:
   - `@lexora/core`, `@lexora/database`, `@lexora/types`, `@lexora/validation`, `@lexora/utils`, `@lexora/i18n`, `@lexora/design-tokens`
3. **Implement a SQLite adapter** (`apps/mobile/src/db/sqlite-repositories.ts`) using `expo-sqlite` conforming to `LexoraRepositories` from `@lexora/database`.
4. **Day-to-day development in VS Code** (no Android Studio required):
   ```bash
   npx expo start
   ```
   Scan the QR code using **Expo Go** on an Android device.
5. **Production Android build (AAB) for Google Play Console via EAS Build:**
   ```bash
   npm install -g eas-cli
   eas login
   eas build:configure
   eas build --platform android --profile production
   ```
   EAS builds the signed `.aab` in the cloud ready for upload to Google Play Console. The same codebase supports iOS builds with `eas build --platform ios --profile production`.
