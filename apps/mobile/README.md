# LEXORA Mobile (`apps/mobile`)

Real native **React Native + Expo + TypeScript** mobile app foundation sharing `@lexora/core`, `@lexora/database`, `@lexora/types`, `@lexora/validation`, `@lexora/utils`, `@lexora/i18n`, and `@lexora/design-tokens` directly with the web app.

No WebView wrapper is used, and **Android Studio is not required** for everyday development.

## Local Development (VS Code + Expo Go)

1. Uncomment `"apps/mobile"` in the root `pnpm-workspace.yaml`.
2. Install dependencies:
   ```bash
   pnpm install
   ```
3. Start the Metro bundler:
   ```bash
   cd apps/mobile
   npx expo start
   ```
4. Scan the QR code with **Expo Go** on your Android phone (or iOS device).

## Local Persistence

Uses **`expo-sqlite`** (`src/db/sqlite-repositories.ts`) implementing the exact `LexoraRepositories` contract from `@lexora/database` — including `words`, `collections`, `word_collections`, `sources`, `word_sources`, `documents`, `review_states`, `review_logs`, `profile`, and `metadata`.

## Production Android Build (AAB for Google Play Console)

```bash
npm install -g eas-cli
eas login
eas build:configure
eas build --platform android --profile production
```

The `production` profile in `eas.json` builds a signed **Android App Bundle (`.aab`)** ready for Google Play Console. Use `--profile preview` for an installable test `.apk`, or `--platform ios --profile production` for App Store builds.
