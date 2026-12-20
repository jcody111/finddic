import type { SQLiteDatabase } from "expo-sqlite";
import type { LexoraRepositories } from "@lexora/database";
import type {
  Collection,
  DocumentEntity,
  LearningGoals,
  LexoraBackupPayload,
  ReviewLog,
  ReviewState,
  Source,
  UserProfile,
  Word,
  WordCollection,
  WordSource,
} from "@lexora/types";

const GOALS_KEY = "lexora_learning_goals_v1";

/**
 * Initializes the local SQLite schema for LEXORA on Android & iOS (Expo).
 */
export async function initLexoraSqliteSchema(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS words (
      id TEXT PRIMARY KEY NOT NULL,
      term TEXT NOT NULL,
      normalizedTerm TEXT NOT NULL UNIQUE,
      translation TEXT,
      definition TEXT,
      pronunciation TEXT,
      exampleSentence TEXT,
      personalNotes TEXT,
      learningStatus TEXT NOT NULL,
      tagsJson TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS collections (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      sourceType TEXT NOT NULL,
      cover TEXT,
      color TEXT,
      tagsJson TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS word_collections (
      id TEXT PRIMARY KEY NOT NULL,
      wordId TEXT NOT NULL,
      collectionId TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      UNIQUE(wordId, collectionId)
    );

    CREATE TABLE IF NOT EXISTS sources (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      type TEXT NOT NULL,
      author TEXT,
      url TEXT,
      description TEXT,
      fileId TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS word_sources (
      id TEXT PRIMARY KEY NOT NULL,
      wordId TEXT NOT NULL,
      sourceId TEXT NOT NULL,
      originalSentence TEXT,
      pageNumber INTEGER,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      type TEXT NOT NULL,
      content TEXT NOT NULL,
      plainText TEXT,
      sourceId TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS review_states (
      wordId TEXT PRIMARY KEY NOT NULL,
      easeFactor REAL NOT NULL,
      intervalDays INTEGER NOT NULL,
      repetitions INTEGER NOT NULL,
      lapses INTEGER NOT NULL,
      dueAt TEXT NOT NULL,
      lastReviewedAt TEXT,
      lastRating TEXT,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS review_logs (
      id TEXT PRIMARY KEY NOT NULL,
      wordId TEXT NOT NULL,
      rating TEXT NOT NULL,
      reviewedAt TEXT NOT NULL,
      previousIntervalDays INTEGER NOT NULL,
      nextIntervalDays INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS profile (
      id TEXT PRIMARY KEY NOT NULL,
      displayName TEXT NOT NULL,
      avatar TEXT,
      coverImage TEXT,
      bio TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS metadata (
      key TEXT PRIMARY KEY NOT NULL,
      valueJson TEXT NOT NULL
    );
  `);
}

function parseTags(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function rowToWord(r: Record<string, unknown>): Word {
  return {
    id: String(r.id),
    term: String(r.term),
    normalizedTerm: String(r.normalizedTerm),
    translation: (r.translation as string | null) ?? undefined,
    definition: (r.definition as string | null) ?? undefined,
    pronunciation: (r.pronunciation as string | null) ?? undefined,
    exampleSentence: (r.exampleSentence as string | null) ?? undefined,
    personalNotes: (r.personalNotes as string | null) ?? undefined,
    learningStatus: String(r.learningStatus) as Word["learningStatus"],
    tags: parseTags(r.tagsJson as string | null),
    createdAt: String(r.createdAt),
    updatedAt: String(r.updatedAt),
  };
}

function rowToCollection(r: Record<string, unknown>): Collection {
  return {
    id: String(r.id),
    title: String(r.title),
    description: (r.description as string | null) ?? undefined,
    sourceType: String(r.sourceType) as Collection["sourceType"],
    cover: (r.cover as string | null) ?? undefined,
    color: (r.color as string | null) ?? undefined,
    tags: parseTags(r.tagsJson as string | null),
    createdAt: String(r.createdAt),
    updatedAt: String(r.updatedAt),
  };
}

/**
 * Full Expo SQLite implementation of the shared `LexoraRepositories` contract.
 * Works directly with `@lexora/core`'s `LexoraService` with zero business-logic changes.
 */
export function createSqliteRepositories(db: SQLiteDatabase): LexoraRepositories {
  return {
    words: {
      getAll: async () => {
        const rows = await db.getAllAsync<Record<string, unknown>>("SELECT * FROM words");
        return rows.map(rowToWord);
      },
      getById: async (id) => {
        const row = await db.getFirstAsync<Record<string, unknown>>(
          "SELECT * FROM words WHERE id = ?",
          [id],
        );
        return row ? rowToWord(row) : null;
      },
      getByNormalizedTerm: async (norm) => {
        const row = await db.getFirstAsync<Record<string, unknown>>(
          "SELECT * FROM words WHERE normalizedTerm = ?",
          [norm],
        );
        return row ? rowToWord(row) : null;
      },
      create: async (w) => {
        await db.runAsync(
          `INSERT INTO words (id, term, normalizedTerm, translation, definition, pronunciation, exampleSentence, personalNotes, learningStatus, tagsJson, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            w.id,
            w.term,
            w.normalizedTerm,
            w.translation ?? null,
            w.definition ?? null,
            w.pronunciation ?? null,
            w.exampleSentence ?? null,
            w.personalNotes ?? null,
            w.learningStatus,
            JSON.stringify(w.tags),
            w.createdAt,
            w.updatedAt,
          ],
        );
        return w;
      },
      update: async (id, patch) => {
        const cur = await db.getFirstAsync<Record<string, unknown>>(
          "SELECT * FROM words WHERE id = ?",
          [id],
        );
        if (!cur) throw new Error("Word not found");
        const next: Word = { ...rowToWord(cur), ...patch, id };
        await db.runAsync(
          `UPDATE words SET term=?, normalizedTerm=?, translation=?, definition=?, pronunciation=?, exampleSentence=?, personalNotes=?, learningStatus=?, tagsJson=?, updatedAt=? WHERE id=?`,
          [
            next.term,
            next.normalizedTerm,
            next.translation ?? null,
            next.definition ?? null,
            next.pronunciation ?? null,
            next.exampleSentence ?? null,
            next.personalNotes ?? null,
            next.learningStatus,
            JSON.stringify(next.tags),
            next.updatedAt,
            id,
          ],
        );
        return next;
      },
      delete: async (id) => {
        await db.runAsync("DELETE FROM words WHERE id = ?", [id]);
      },
    },

    collections: {
      getAll: async () => {
        const rows = await db.getAllAsync<Record<string, unknown>>("SELECT * FROM collections");
        return rows.map(rowToCollection);
      },
      getById: async (id) => {
        const row = await db.getFirstAsync<Record<string, unknown>>(
          "SELECT * FROM collections WHERE id = ?",
          [id],
        );
        return row ? rowToCollection(row) : null;
      },
      create: async (c) => {
        await db.runAsync(
          `INSERT INTO collections (id, title, description, sourceType, cover, color, tagsJson, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            c.id,
            c.title,
            c.description ?? null,
            c.sourceType,
            c.cover ?? null,
            c.color ?? null,
            JSON.stringify(c.tags),
            c.createdAt,
            c.updatedAt,
          ],
        );
        return c;
      },
      update: async (id, patch) => {
        const cur = await db.getFirstAsync<Record<string, unknown>>(
          "SELECT * FROM collections WHERE id = ?",
          [id],
        );
        if (!cur) throw new Error("Collection not found");
        const next: Collection = { ...rowToCollection(cur), ...patch, id };
        await db.runAsync(
          `UPDATE collections SET title=?, description=?, sourceType=?, cover=?, color=?, tagsJson=?, updatedAt=? WHERE id=?`,
          [
            next.title,
            next.description ?? null,
            next.sourceType,
            next.cover ?? null,
            next.color ?? null,
            JSON.stringify(next.tags),
            next.updatedAt,
            id,
          ],
        );
        return next;
      },
      delete: async (id) => {
        await db.runAsync("DELETE FROM collections WHERE id = ?", [id]);
      },
    },

    wordCollections: {
      getAll: () => db.getAllAsync<WordCollection>("SELECT * FROM word_collections"),
      getByWordId: (wordId) =>
        db.getAllAsync<WordCollection>("SELECT * FROM word_collections WHERE wordId = ?", [
          wordId,
        ]),
      getByCollectionId: (collectionId) =>
        db.getAllAsync<WordCollection>(
          "SELECT * FROM word_collections WHERE collectionId = ?",
          [collectionId],
        ),
      link: async (link) => {
        await db.runAsync(
          `INSERT OR REPLACE INTO word_collections (id, wordId, collectionId, createdAt) VALUES (?, ?, ?, ?)`,
          [link.id, link.wordId, link.collectionId, link.createdAt],
        );
        return link;
      },
      unlink: async (wordId, collectionId) => {
        await db.runAsync(
          "DELETE FROM word_collections WHERE wordId = ? AND collectionId = ?",
          [wordId, collectionId],
        );
      },
      deleteByWordId: async (wordId) => {
        await db.runAsync("DELETE FROM word_collections WHERE wordId = ?", [wordId]);
      },
      deleteByCollectionId: async (collectionId) => {
        await db.runAsync("DELETE FROM word_collections WHERE collectionId = ?", [
          collectionId,
        ]);
      },
    },

    sources: {
      getAll: () => db.getAllAsync<Source>("SELECT * FROM sources"),
      getById: (id) => db.getFirstAsync<Source>("SELECT * FROM sources WHERE id = ?", [id]),
      create: async (s) => {
        await db.runAsync(
          `INSERT INTO sources (id, title, type, author, url, description, fileId, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            s.id,
            s.title,
            s.type,
            s.author ?? null,
            s.url ?? null,
            s.description ?? null,
            s.fileId ?? null,
            s.createdAt,
            s.updatedAt,
          ],
        );
        return s;
      },
      update: async (id, patch) => {
        const cur = await db.getFirstAsync<Source>("SELECT * FROM sources WHERE id = ?", [id]);
        if (!cur) throw new Error("Source not found");
        const next: Source = { ...cur, ...patch, id };
        await db.runAsync(
          `UPDATE sources SET title=?, type=?, author=?, url=?, description=?, fileId=?, updatedAt=? WHERE id=?`,
          [
            next.title,
            next.type,
            next.author ?? null,
            next.url ?? null,
            next.description ?? null,
            next.fileId ?? null,
            next.updatedAt,
            id,
          ],
        );
        return next;
      },
      delete: async (id) => {
        await db.runAsync("DELETE FROM sources WHERE id = ?", [id]);
      },
    },

    wordSources: {
      getAll: () => db.getAllAsync<WordSource>("SELECT * FROM word_sources"),
      getByWordId: (wordId) =>
        db.getAllAsync<WordSource>("SELECT * FROM word_sources WHERE wordId = ?", [wordId]),
      getBySourceId: (sourceId) =>
        db.getAllAsync<WordSource>("SELECT * FROM word_sources WHERE sourceId = ?", [
          sourceId,
        ]),
      create: async (ws) => {
        await db.runAsync(
          `INSERT INTO word_sources (id, wordId, sourceId, originalSentence, pageNumber, createdAt)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            ws.id,
            ws.wordId,
            ws.sourceId,
            ws.originalSentence ?? null,
            ws.pageNumber ?? null,
            ws.createdAt,
          ],
        );
        return ws;
      },
      update: async (id, patch) => {
        const cur = await db.getFirstAsync<WordSource>(
          "SELECT * FROM word_sources WHERE id = ?",
          [id],
        );
        if (!cur) throw new Error("WordSource not found");
        const next: WordSource = { ...cur, ...patch, id };
        await db.runAsync(
          `UPDATE word_sources SET originalSentence=?, pageNumber=? WHERE id=?`,
          [next.originalSentence ?? null, next.pageNumber ?? null, id],
        );
        return next;
      },
      delete: async (id) => {
        await db.runAsync("DELETE FROM word_sources WHERE id = ?", [id]);
      },
      deleteByWordId: async (wordId) => {
        await db.runAsync("DELETE FROM word_sources WHERE wordId = ?", [wordId]);
      },
      deleteBySourceId: async (sourceId) => {
        await db.runAsync("DELETE FROM word_sources WHERE sourceId = ?", [sourceId]);
      },
    },

    documents: {
      getAll: () => db.getAllAsync<DocumentEntity>("SELECT * FROM documents"),
      getById: (id) =>
        db.getFirstAsync<DocumentEntity>("SELECT * FROM documents WHERE id = ?", [id]),
      create: async (d) => {
        await db.runAsync(
          `INSERT INTO documents (id, title, type, content, plainText, sourceId, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            d.id,
            d.title,
            d.type,
            d.content,
            d.plainText ?? null,
            d.sourceId ?? null,
            d.createdAt,
            d.updatedAt,
          ],
        );
        return d;
      },
      update: async (id, patch) => {
        const cur = await db.getFirstAsync<DocumentEntity>(
          "SELECT * FROM documents WHERE id = ?",
          [id],
        );
        if (!cur) throw new Error("Document not found");
        const next: DocumentEntity = { ...cur, ...patch, id };
        await db.runAsync(
          `UPDATE documents SET title=?, type=?, content=?, plainText=?, sourceId=?, updatedAt=? WHERE id=?`,
          [
            next.title,
            next.type,
            next.content,
            next.plainText ?? null,
            next.sourceId ?? null,
            next.updatedAt,
            id,
          ],
        );
        return next;
      },
      delete: async (id) => {
        await db.runAsync("DELETE FROM documents WHERE id = ?", [id]);
      },
    },

    profile: {
      get: () => db.getFirstAsync<UserProfile>("SELECT * FROM profile LIMIT 1"),
      save: async (p) => {
        await db.runAsync(
          `INSERT OR REPLACE INTO profile (id, displayName, avatar, coverImage, bio, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            p.id,
            p.displayName,
            p.avatar ?? null,
            p.coverImage ?? null,
            p.bio ?? null,
            p.createdAt,
            p.updatedAt,
          ],
        );
        return p;
      },
    },

    metadata: {
      get: async <T>(key: string) => {
        const row = await db.getFirstAsync<{ valueJson: string }>(
          "SELECT valueJson FROM metadata WHERE key = ?",
          [key],
        );
        return row ? (JSON.parse(row.valueJson) as T) : null;
      },
      set: async <T>(key: string, value: T) => {
        await db.runAsync(
          "INSERT OR REPLACE INTO metadata (key, valueJson) VALUES (?, ?)",
          [key, JSON.stringify(value)],
        );
      },
    },

    reviews: {
      getAllStates: () => db.getAllAsync<ReviewState>("SELECT * FROM review_states"),
      getStateByWordId: (wordId) =>
        db.getFirstAsync<ReviewState>("SELECT * FROM review_states WHERE wordId = ?", [
          wordId,
        ]),
      saveState: async (s) => {
        await db.runAsync(
          `INSERT OR REPLACE INTO review_states (wordId, easeFactor, intervalDays, repetitions, lapses, dueAt, lastReviewedAt, lastRating, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            s.wordId,
            s.easeFactor,
            s.intervalDays,
            s.repetitions,
            s.lapses,
            s.dueAt,
            s.lastReviewedAt ?? null,
            s.lastRating ?? null,
            s.updatedAt,
          ],
        );
        return s;
      },
      deleteStateByWordId: async (wordId) => {
        await db.runAsync("DELETE FROM review_states WHERE wordId = ?", [wordId]);
      },
      getLogs: () => db.getAllAsync<ReviewLog>("SELECT * FROM review_logs"),
      addLog: async (l) => {
        await db.runAsync(
          `INSERT INTO review_logs (id, wordId, rating, reviewedAt, previousIntervalDays, nextIntervalDays)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            l.id,
            l.wordId,
            l.rating,
            l.reviewedAt,
            l.previousIntervalDays,
            l.nextIntervalDays,
          ],
        );
        return l;
      },
      deleteLogsByWordId: async (wordId) => {
        await db.runAsync("DELETE FROM review_logs WHERE wordId = ?", [wordId]);
      },
      getGoals: async () => {
        const row = await db.getFirstAsync<{ valueJson: string }>(
          "SELECT valueJson FROM metadata WHERE key = ?",
          [GOALS_KEY],
        );
        return row ? (JSON.parse(row.valueJson) as LearningGoals) : null;
      },
      saveGoals: async (goals) => {
        await db.runAsync(
          "INSERT OR REPLACE INTO metadata (key, valueJson) VALUES (?, ?)",
          [GOALS_KEY, JSON.stringify(goals)],
        );
        return goals;
      },
    },

    backup: {
      exportAll: async (): Promise<LexoraBackupPayload["data"]> => {
        const [
          wordsRows,
          collectionsRows,
          wordCollections,
          sources,
          wordSources,
          documents,
          profile,
          reviewStates,
          reviewLogs,
          goalsRow,
        ] = await Promise.all([
          db.getAllAsync<Record<string, unknown>>("SELECT * FROM words"),
          db.getAllAsync<Record<string, unknown>>("SELECT * FROM collections"),
          db.getAllAsync<WordCollection>("SELECT * FROM word_collections"),
          db.getAllAsync<Source>("SELECT * FROM sources"),
          db.getAllAsync<WordSource>("SELECT * FROM word_sources"),
          db.getAllAsync<DocumentEntity>("SELECT * FROM documents"),
          db.getFirstAsync<UserProfile>("SELECT * FROM profile LIMIT 1"),
          db.getAllAsync<ReviewState>("SELECT * FROM review_states"),
          db.getAllAsync<ReviewLog>("SELECT * FROM review_logs"),
          db.getFirstAsync<{ valueJson: string }>(
            "SELECT valueJson FROM metadata WHERE key = ?",
            [GOALS_KEY],
          ),
        ]);
        return {
          words: wordsRows.map(rowToWord),
          collections: collectionsRows.map(rowToCollection),
          wordCollections,
          sources,
          wordSources,
          documents,
          profile: profile ?? null,
          reviewStates,
          reviewLogs,
          learningGoals: goalsRow ? (JSON.parse(goalsRow.valueJson) as LearningGoals) : null,
        };
      },
      importAll: async (data, mode) => {
        await db.withTransactionAsync(async () => {
          if (mode === "replace") {
            await db.execAsync(`
              DELETE FROM words;
              DELETE FROM collections;
              DELETE FROM word_collections;
              DELETE FROM sources;
              DELETE FROM word_sources;
              DELETE FROM documents;
              DELETE FROM review_states;
              DELETE FROM review_logs;
              DELETE FROM profile;
            `);
          }
          for (const w of data.words) {
            await db.runAsync(
              `INSERT OR REPLACE INTO words (id, term, normalizedTerm, translation, definition, pronunciation, exampleSentence, personalNotes, learningStatus, tagsJson, createdAt, updatedAt)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                w.id,
                w.term,
                w.normalizedTerm,
                w.translation ?? null,
                w.definition ?? null,
                w.pronunciation ?? null,
                w.exampleSentence ?? null,
                w.personalNotes ?? null,
                w.learningStatus,
                JSON.stringify(w.tags),
                w.createdAt,
                w.updatedAt,
              ],
            );
          }
          for (const c of data.collections) {
            await db.runAsync(
              `INSERT OR REPLACE INTO collections (id, title, description, sourceType, cover, color, tagsJson, createdAt, updatedAt)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                c.id,
                c.title,
                c.description ?? null,
                c.sourceType,
                c.cover ?? null,
                c.color ?? null,
                JSON.stringify(c.tags),
                c.createdAt,
                c.updatedAt,
              ],
            );
          }
          for (const wc of data.wordCollections) {
            await db.runAsync(
              `INSERT OR REPLACE INTO word_collections (id, wordId, collectionId, createdAt) VALUES (?, ?, ?, ?)`,
              [wc.id, wc.wordId, wc.collectionId, wc.createdAt],
            );
          }
          for (const s of data.sources) {
            await db.runAsync(
              `INSERT OR REPLACE INTO sources (id, title, type, author, url, description, fileId, createdAt, updatedAt)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                s.id,
                s.title,
                s.type,
                s.author ?? null,
                s.url ?? null,
                s.description ?? null,
                s.fileId ?? null,
                s.createdAt,
                s.updatedAt,
              ],
            );
          }
          for (const ws of data.wordSources) {
            await db.runAsync(
              `INSERT OR REPLACE INTO word_sources (id, wordId, sourceId, originalSentence, pageNumber, createdAt)
               VALUES (?, ?, ?, ?, ?, ?)`,
              [
                ws.id,
                ws.wordId,
                ws.sourceId,
                ws.originalSentence ?? null,
                ws.pageNumber ?? null,
                ws.createdAt,
              ],
            );
          }
          for (const d of data.documents) {
            await db.runAsync(
              `INSERT OR REPLACE INTO documents (id, title, type, content, plainText, sourceId, createdAt, updatedAt)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                d.id,
                d.title,
                d.type,
                d.content,
                d.plainText ?? null,
                d.sourceId ?? null,
                d.createdAt,
                d.updatedAt,
              ],
            );
          }
          for (const rs of data.reviewStates ?? []) {
            await db.runAsync(
              `INSERT OR REPLACE INTO review_states (wordId, easeFactor, intervalDays, repetitions, lapses, dueAt, lastReviewedAt, lastRating, updatedAt)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                rs.wordId,
                rs.easeFactor,
                rs.intervalDays,
                rs.repetitions,
                rs.lapses,
                rs.dueAt,
                rs.lastReviewedAt ?? null,
                rs.lastRating ?? null,
                rs.updatedAt,
              ],
            );
          }
          for (const rl of data.reviewLogs ?? []) {
            await db.runAsync(
              `INSERT OR REPLACE INTO review_logs (id, wordId, rating, reviewedAt, previousIntervalDays, nextIntervalDays)
               VALUES (?, ?, ?, ?, ?, ?)`,
              [
                rl.id,
                rl.wordId,
                rl.rating,
                rl.reviewedAt,
                rl.previousIntervalDays,
                rl.nextIntervalDays,
              ],
            );
          }
          if (data.profile) {
            await db.runAsync(
              `INSERT OR REPLACE INTO profile (id, displayName, avatar, coverImage, bio, createdAt, updatedAt)
               VALUES (?, ?, ?, ?, ?, ?, ?)`,
              [
                data.profile.id,
                data.profile.displayName,
                data.profile.avatar ?? null,
                data.profile.coverImage ?? null,
                data.profile.bio ?? null,
                data.profile.createdAt,
                data.profile.updatedAt,
              ],
            );
          }
          if (data.learningGoals) {
            await db.runAsync(
              "INSERT OR REPLACE INTO metadata (key, valueJson) VALUES (?, ?)",
              [GOALS_KEY, JSON.stringify(data.learningGoals)],
            );
          }
        });
      },
      clearAll: async () => {
        await db.execAsync(`
          DELETE FROM words;
          DELETE FROM collections;
          DELETE FROM word_collections;
          DELETE FROM sources;
          DELETE FROM word_sources;
          DELETE FROM documents;
          DELETE FROM review_states;
          DELETE FROM review_logs;
          DELETE FROM profile;
          DELETE FROM metadata;
        `);
      },
    },
  };
}
