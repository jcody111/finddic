import type { LexoraRepositories } from "@lexora/database";
import type { LearningGoals, LexoraBackupPayload } from "@lexora/types";
import type { LexoraDexieDB } from "./dexie-db";

const GOALS_METADATA_KEY = "lexora_learning_goals_v1";

export function createDexieRepositories(db: LexoraDexieDB): LexoraRepositories {
  return {
    words: {
      getAll: () => db.words.toArray(),
      getById: async (id) => (await db.words.get(id)) ?? null,
      getByNormalizedTerm: async (norm) =>
        (await db.words.where("normalizedTerm").equals(norm).first()) ?? null,
      create: async (word) => {
        await db.words.add(word);
        return word;
      },
      update: async (id, patch) => {
        await db.words.update(id, patch);
        const updated = await db.words.get(id);
        if (!updated) throw new Error("Word not found");
        return updated;
      },
      delete: (id) => db.words.delete(id),
    },

    collections: {
      getAll: () => db.collections.toArray(),
      getById: async (id) => (await db.collections.get(id)) ?? null,
      create: async (collection) => {
        await db.collections.add(collection);
        return collection;
      },
      update: async (id, patch) => {
        await db.collections.update(id, patch);
        const updated = await db.collections.get(id);
        if (!updated) throw new Error("Collection not found");
        return updated;
      },
      delete: (id) => db.collections.delete(id),
    },

    wordCollections: {
      getAll: () => db.wordCollections.toArray(),
      getByWordId: (wordId) => db.wordCollections.where("wordId").equals(wordId).toArray(),
      getByCollectionId: (collectionId) =>
        db.wordCollections.where("collectionId").equals(collectionId).toArray(),
      link: async (link) => {
        await db.wordCollections.put(link);
        return link;
      },
      unlink: async (wordId, collectionId) => {
        await db.wordCollections
          .where("[wordId+collectionId]")
          .equals([wordId, collectionId])
          .delete();
      },
      deleteByWordId: async (wordId) => {
        await db.wordCollections.where("wordId").equals(wordId).delete();
      },
      deleteByCollectionId: async (collectionId) => {
        await db.wordCollections.where("collectionId").equals(collectionId).delete();
      },
    },

    sources: {
      getAll: () => db.sources.toArray(),
      getById: async (id) => (await db.sources.get(id)) ?? null,
      create: async (source) => {
        await db.sources.add(source);
        return source;
      },
      update: async (id, patch) => {
        await db.sources.update(id, patch);
        const updated = await db.sources.get(id);
        if (!updated) throw new Error("Source not found");
        return updated;
      },
      delete: (id) => db.sources.delete(id),
    },

    wordSources: {
      getAll: () => db.wordSources.toArray(),
      getByWordId: (wordId) => db.wordSources.where("wordId").equals(wordId).toArray(),
      getBySourceId: (sourceId) => db.wordSources.where("sourceId").equals(sourceId).toArray(),
      create: async (link) => {
        await db.wordSources.add(link);
        return link;
      },
      update: async (id, patch) => {
        await db.wordSources.update(id, patch);
        const updated = await db.wordSources.get(id);
        if (!updated) throw new Error("WordSource not found");
        return updated;
      },
      delete: (id) => db.wordSources.delete(id),
      deleteByWordId: async (wordId) => {
        await db.wordSources.where("wordId").equals(wordId).delete();
      },
      deleteBySourceId: async (sourceId) => {
        await db.wordSources.where("sourceId").equals(sourceId).delete();
      },
    },

    documents: {
      getAll: () => db.documents.toArray(),
      getById: async (id) => (await db.documents.get(id)) ?? null,
      create: async (doc) => {
        await db.documents.add(doc);
        return doc;
      },
      update: async (id, patch) => {
        await db.documents.update(id, patch);
        const updated = await db.documents.get(id);
        if (!updated) throw new Error("Document not found");
        return updated;
      },
      delete: (id) => db.documents.delete(id),
    },

    profile: {
      get: async () => (await db.profile.toCollection().first()) ?? null,
      save: async (profile) => {
        await db.profile.put(profile);
        return profile;
      },
    },

    metadata: {
      get: async <T>(key: string) => {
        const rec = await db.metadata.get(key);
        return rec ? (rec.value as T) : null;
      },
      set: async <T>(key: string, value: T) => {
        await db.metadata.put({ key, value });
      },
    },

    backup: {
      exportAll: async (): Promise<LexoraBackupPayload["data"]> => {
        const [
          words,
          collections,
          wordCollections,
          sources,
          wordSources,
          documents,
          profiles,
          reviewStates,
          reviewLogs,
          goalsRec,
        ] = await Promise.all([
          db.words.toArray(),
          db.collections.toArray(),
          db.wordCollections.toArray(),
          db.sources.toArray(),
          db.wordSources.toArray(),
          db.documents.toArray(),
          db.profile.toArray(),
          db.reviewStates.toArray(),
          db.reviewLogs.toArray(),
          db.metadata.get(GOALS_METADATA_KEY),
        ]);
        return {
          words,
          collections,
          wordCollections,
          sources,
          wordSources,
          documents,
          profile: profiles[0] ?? null,
          reviewStates,
          reviewLogs,
          learningGoals: goalsRec ? (goalsRec.value as LearningGoals) : null,
        };
      },
      importAll: async (data, mode) => {
        await db.transaction(
          "rw",
          [
            db.words,
            db.collections,
            db.wordCollections,
            db.sources,
            db.wordSources,
            db.documents,
            db.profile,
            db.reviewStates,
            db.reviewLogs,
            db.metadata,
          ],
          async () => {
            if (mode === "replace") {
              await Promise.all([
                db.words.clear(),
                db.collections.clear(),
                db.wordCollections.clear(),
                db.sources.clear(),
                db.wordSources.clear(),
                db.documents.clear(),
                db.profile.clear(),
                db.reviewStates.clear(),
                db.reviewLogs.clear(),
                db.metadata.delete(GOALS_METADATA_KEY),
              ]);
            }
            if (data.words.length > 0) await db.words.bulkPut(data.words);
            if (data.collections.length > 0) await db.collections.bulkPut(data.collections);
            if (data.wordCollections.length > 0)
              await db.wordCollections.bulkPut(data.wordCollections);
            if (data.sources.length > 0) await db.sources.bulkPut(data.sources);
            if (data.wordSources.length > 0) await db.wordSources.bulkPut(data.wordSources);
            if (data.documents.length > 0) await db.documents.bulkPut(data.documents);
            if (data.profile) await db.profile.put(data.profile);
            if (data.reviewStates && data.reviewStates.length > 0) {
              await db.reviewStates.bulkPut(data.reviewStates);
            }
            if (data.reviewLogs && data.reviewLogs.length > 0) {
              await db.reviewLogs.bulkPut(data.reviewLogs);
            }
            if (data.learningGoals) {
              await db.metadata.put({ key: GOALS_METADATA_KEY, value: data.learningGoals });
            }
          },
        );
      },
      clearAll: async () => {
        await db.transaction(
          "rw",
          [
            db.words,
            db.collections,
            db.wordCollections,
            db.sources,
            db.wordSources,
            db.documents,
            db.profile,
            db.files,
            db.reviewStates,
            db.reviewLogs,
            db.metadata,
          ],
          async () => {
            await Promise.all([
              db.words.clear(),
              db.collections.clear(),
              db.wordCollections.clear(),
              db.sources.clear(),
              db.wordSources.clear(),
              db.documents.clear(),
              db.profile.clear(),
              db.files.clear(),
              db.reviewStates.clear(),
              db.reviewLogs.clear(),
              db.metadata.delete(GOALS_METADATA_KEY),
            ]);
          },
        );
      },
    },

    reviews: {
      getAllStates: () => db.reviewStates.toArray(),
      getStateByWordId: async (wordId) => (await db.reviewStates.get(wordId)) ?? null,
      saveState: async (state) => {
        await db.reviewStates.put(state);
        return state;
      },
      deleteStateByWordId: (wordId) => db.reviewStates.delete(wordId),
      getLogs: () => db.reviewLogs.toArray(),
      addLog: async (log) => {
        await db.reviewLogs.add(log);
        return log;
      },
      deleteLogsByWordId: async (wordId) => {
        await db.reviewLogs.where("wordId").equals(wordId).delete();
      },
      getGoals: async () => {
        const rec = await db.metadata.get(GOALS_METADATA_KEY);
        return rec ? (rec.value as LearningGoals) : null;
      },
      saveGoals: async (goals) => {
        await db.metadata.put({ key: GOALS_METADATA_KEY, value: goals });
        return goals;
      },
    },
  };
}
