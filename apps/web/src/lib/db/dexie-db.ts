import Dexie, { type Table } from "dexie";
import type {
  Collection,
  DocumentEntity,
  ReviewLog,
  ReviewState,
  Source,
  StoredFileMeta,
  UserProfile,
  Word,
  WordCollection,
  WordSource,
} from "@lexora/types";

export interface MetadataRecord {
  key: string;
  value: unknown;
}

export interface StoredFileBlob extends StoredFileMeta {
  data: ArrayBuffer;
}

export class LexoraDexieDB extends Dexie {
  words!: Table<Word, string>;
  collections!: Table<Collection, string>;
  wordCollections!: Table<WordCollection, string>;
  sources!: Table<Source, string>;
  wordSources!: Table<WordSource, string>;
  documents!: Table<DocumentEntity, string>;
  profile!: Table<UserProfile, string>;
  metadata!: Table<MetadataRecord, string>;
  files!: Table<StoredFileBlob, string>;
  reviewStates!: Table<ReviewState, string>;
  reviewLogs!: Table<ReviewLog, string>;

  constructor() {
    super("lexora_db");
    this.version(1).stores({
      words: "id, &normalizedTerm, learningStatus, createdAt, updatedAt, *tags",
      collections: "id, sourceType, createdAt, updatedAt, *tags",
      wordCollections: "id, wordId, collectionId, [wordId+collectionId]",
      sources: "id, type, createdAt, updatedAt, fileId",
      wordSources: "id, wordId, sourceId, createdAt",
      documents: "id, type, sourceId, createdAt, updatedAt",
      profile: "id",
      metadata: "key",
      files: "id, sourceId, createdAt",
    });
    this.version(2).stores({
      words: "id, &normalizedTerm, learningStatus, createdAt, updatedAt, *tags",
      collections: "id, sourceType, createdAt, updatedAt, *tags",
      wordCollections: "id, wordId, collectionId, [wordId+collectionId]",
      sources: "id, type, createdAt, updatedAt, fileId",
      wordSources: "id, wordId, sourceId, createdAt",
      documents: "id, type, sourceId, createdAt, updatedAt",
      profile: "id",
      metadata: "key",
      files: "id, sourceId, createdAt",
      reviewStates: "wordId, dueAt, updatedAt",
      reviewLogs: "id, wordId, reviewedAt, rating",
    });
  }
}

let dbInstance: LexoraDexieDB | null = null;

export function getLexoraDb(): LexoraDexieDB {
  if (typeof window === "undefined") {
    throw new Error("IndexedDB is only available in the browser");
  }
  if (!dbInstance) {
    dbInstance = new LexoraDexieDB();
  }
  return dbInstance;
}
