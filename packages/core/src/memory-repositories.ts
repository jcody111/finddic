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

/**
 * Pure in-memory repository adapter for unit tests and non-browser environments.
 */
export function createMemoryRepositories(): LexoraRepositories {
  const words = new Map<string, Word>();
  const collections = new Map<string, Collection>();
  const wordCollections = new Map<string, WordCollection>();
  const sources = new Map<string, Source>();
  const wordSources = new Map<string, WordSource>();
  const documents = new Map<string, DocumentEntity>();
  const reviewStates = new Map<string, ReviewState>();
  const reviewLogs = new Map<string, ReviewLog>();
  const metadata = new Map<string, unknown>();
  let profile: UserProfile | null = null;
  let learningGoals: LearningGoals | null = null;

  return {
    words: {
      getAll: async () => [...words.values()],
      getById: async (id) => words.get(id) ?? null,
      getByNormalizedTerm: async (norm) =>
        [...words.values()].find((w) => w.normalizedTerm === norm) ?? null,
      create: async (w) => {
        words.set(w.id, { ...w });
        return { ...w };
      },
      update: async (id, patch) => {
        const cur = words.get(id);
        if (!cur) throw new Error("Word not found");
        const next = { ...cur, ...patch, id };
        words.set(id, next);
        return { ...next };
      },
      delete: async (id) => {
        words.delete(id);
      },
    },
    collections: {
      getAll: async () => [...collections.values()],
      getById: async (id) => collections.get(id) ?? null,
      create: async (c) => {
        collections.set(c.id, { ...c });
        return { ...c };
      },
      update: async (id, patch) => {
        const cur = collections.get(id);
        if (!cur) throw new Error("Collection not found");
        const next = { ...cur, ...patch, id };
        collections.set(id, next);
        return { ...next };
      },
      delete: async (id) => {
        collections.delete(id);
      },
    },
    wordCollections: {
      getAll: async () => [...wordCollections.values()],
      getByWordId: async (wordId) =>
        [...wordCollections.values()].filter((wc) => wc.wordId === wordId),
      getByCollectionId: async (collectionId) =>
        [...wordCollections.values()].filter((wc) => wc.collectionId === collectionId),
      link: async (link) => {
        wordCollections.set(link.id, { ...link });
        return { ...link };
      },
      unlink: async (wordId, collectionId) => {
        for (const [key, val] of wordCollections.entries()) {
          if (val.wordId === wordId && val.collectionId === collectionId) {
            wordCollections.delete(key);
          }
        }
      },
      deleteByWordId: async (wordId) => {
        for (const [key, val] of wordCollections.entries()) {
          if (val.wordId === wordId) wordCollections.delete(key);
        }
      },
      deleteByCollectionId: async (collectionId) => {
        for (const [key, val] of wordCollections.entries()) {
          if (val.collectionId === collectionId) wordCollections.delete(key);
        }
      },
    },
    sources: {
      getAll: async () => [...sources.values()],
      getById: async (id) => sources.get(id) ?? null,
      create: async (s) => {
        sources.set(s.id, { ...s });
        return { ...s };
      },
      update: async (id, patch) => {
        const cur = sources.get(id);
        if (!cur) throw new Error("Source not found");
        const next = { ...cur, ...patch, id };
        sources.set(id, next);
        return { ...next };
      },
      delete: async (id) => {
        sources.delete(id);
      },
    },
    wordSources: {
      getAll: async () => [...wordSources.values()],
      getByWordId: async (wordId) =>
        [...wordSources.values()].filter((ws) => ws.wordId === wordId),
      getBySourceId: async (sourceId) =>
        [...wordSources.values()].filter((ws) => ws.sourceId === sourceId),
      create: async (ws) => {
        wordSources.set(ws.id, { ...ws });
        return { ...ws };
      },
      update: async (id, patch) => {
        const cur = wordSources.get(id);
        if (!cur) throw new Error("WordSource not found");
        const next = { ...cur, ...patch, id };
        wordSources.set(id, next);
        return { ...next };
      },
      delete: async (id) => {
        wordSources.delete(id);
      },
      deleteByWordId: async (wordId) => {
        for (const [key, val] of wordSources.entries()) {
          if (val.wordId === wordId) wordSources.delete(key);
        }
      },
      deleteBySourceId: async (sourceId) => {
        for (const [key, val] of wordSources.entries()) {
          if (val.sourceId === sourceId) wordSources.delete(key);
        }
      },
    },
    documents: {
      getAll: async () => [...documents.values()],
      getById: async (id) => documents.get(id) ?? null,
      create: async (d) => {
        documents.set(d.id, { ...d });
        return { ...d };
      },
      update: async (id, patch) => {
        const cur = documents.get(id);
        if (!cur) throw new Error("Document not found");
        const next = { ...cur, ...patch, id };
        documents.set(id, next);
        return { ...next };
      },
      delete: async (id) => {
        documents.delete(id);
      },
    },
    profile: {
      get: async () => (profile ? { ...profile } : null),
      save: async (p) => {
        profile = { ...p };
        return { ...p };
      },
    },
    metadata: {
      get: async <T>(key: string) => (metadata.has(key) ? (metadata.get(key) as T) : null),
      set: async <T>(key: string, value: T) => {
        metadata.set(key, value);
      },
    },
    backup: {
      exportAll: async (): Promise<LexoraBackupPayload["data"]> => ({
        words: [...words.values()],
        collections: [...collections.values()],
        wordCollections: [...wordCollections.values()],
        sources: [...sources.values()],
        wordSources: [...wordSources.values()],
        documents: [...documents.values()],
        profile: profile ? { ...profile } : null,
        reviewStates: [...reviewStates.values()],
        reviewLogs: [...reviewLogs.values()],
        learningGoals: learningGoals ? { ...learningGoals } : null,
      }),
      importAll: async (data, mode) => {
        if (mode === "replace") {
          words.clear();
          collections.clear();
          wordCollections.clear();
          sources.clear();
          wordSources.clear();
          documents.clear();
          reviewStates.clear();
          reviewLogs.clear();
          profile = null;
          learningGoals = null;
        }
        for (const w of data.words) words.set(w.id, { ...w });
        for (const c of data.collections) collections.set(c.id, { ...c });
        for (const wc of data.wordCollections) wordCollections.set(wc.id, { ...wc });
        for (const s of data.sources) sources.set(s.id, { ...s });
        for (const ws of data.wordSources) wordSources.set(ws.id, { ...ws });
        for (const d of data.documents) documents.set(d.id, { ...d });
        for (const rs of data.reviewStates ?? []) reviewStates.set(rs.wordId, { ...rs });
        for (const rl of data.reviewLogs ?? []) reviewLogs.set(rl.id, { ...rl });
        if (data.profile) profile = { ...data.profile };
        if (data.learningGoals) learningGoals = { ...data.learningGoals };
      },
      clearAll: async () => {
        words.clear();
        collections.clear();
        wordCollections.clear();
        sources.clear();
        wordSources.clear();
        documents.clear();
        reviewStates.clear();
        reviewLogs.clear();
        profile = null;
        learningGoals = null;
      },
    },
    reviews: {
      getAllStates: async () => [...reviewStates.values()],
      getStateByWordId: async (wordId) => reviewStates.get(wordId) ?? null,
      saveState: async (state) => {
        reviewStates.set(state.wordId, { ...state });
        return { ...state };
      },
      deleteStateByWordId: async (wordId) => {
        reviewStates.delete(wordId);
      },
      getLogs: async () => [...reviewLogs.values()],
      addLog: async (log) => {
        reviewLogs.set(log.id, { ...log });
        return { ...log };
      },
      deleteLogsByWordId: async (wordId) => {
        for (const [key, val] of reviewLogs.entries()) {
          if (val.wordId === wordId) reviewLogs.delete(key);
        }
      },
      getGoals: async () => (learningGoals ? { ...learningGoals } : null),
      saveGoals: async (goals) => {
        learningGoals = { ...goals };
        return { ...goals };
      },
    },
  };
}
