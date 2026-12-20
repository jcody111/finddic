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

export interface IWordRepository {
  getAll(): Promise<Word[]>;
  getById(id: string): Promise<Word | null>;
  getByNormalizedTerm(normalizedTerm: string): Promise<Word | null>;
  create(word: Word): Promise<Word>;
  update(id: string, patch: Partial<Word>): Promise<Word>;
  delete(id: string): Promise<void>;
}

export interface ICollectionRepository {
  getAll(): Promise<Collection[]>;
  getById(id: string): Promise<Collection | null>;
  create(collection: Collection): Promise<Collection>;
  update(id: string, patch: Partial<Collection>): Promise<Collection>;
  delete(id: string): Promise<void>;
}

export interface IWordCollectionRepository {
  getAll(): Promise<WordCollection[]>;
  getByWordId(wordId: string): Promise<WordCollection[]>;
  getByCollectionId(collectionId: string): Promise<WordCollection[]>;
  link(link: WordCollection): Promise<WordCollection>;
  unlink(wordId: string, collectionId: string): Promise<void>;
  deleteByWordId(wordId: string): Promise<void>;
  deleteByCollectionId(collectionId: string): Promise<void>;
}

export interface ISourceRepository {
  getAll(): Promise<Source[]>;
  getById(id: string): Promise<Source | null>;
  create(source: Source): Promise<Source>;
  update(id: string, patch: Partial<Source>): Promise<Source>;
  delete(id: string): Promise<void>;
}

export interface IWordSourceRepository {
  getAll(): Promise<WordSource[]>;
  getByWordId(wordId: string): Promise<WordSource[]>;
  getBySourceId(sourceId: string): Promise<WordSource[]>;
  create(link: WordSource): Promise<WordSource>;
  update(id: string, patch: Partial<WordSource>): Promise<WordSource>;
  delete(id: string): Promise<void>;
  deleteByWordId(wordId: string): Promise<void>;
  deleteBySourceId(sourceId: string): Promise<void>;
}

export interface IDocumentRepository {
  getAll(): Promise<DocumentEntity[]>;
  getById(id: string): Promise<DocumentEntity | null>;
  create(doc: DocumentEntity): Promise<DocumentEntity>;
  update(id: string, patch: Partial<DocumentEntity>): Promise<DocumentEntity>;
  delete(id: string): Promise<void>;
}

export interface IProfileRepository {
  get(): Promise<UserProfile | null>;
  save(profile: UserProfile): Promise<UserProfile>;
}

export interface IMetadataRepository {
  get<T = unknown>(key: string): Promise<T | null>;
  set<T = unknown>(key: string, value: T): Promise<void>;
}

export interface IBackupRepository {
  exportAll(): Promise<LexoraBackupPayload["data"]>;
  importAll(
    data: LexoraBackupPayload["data"],
    mode: "merge" | "replace",
  ): Promise<void>;
  clearAll(): Promise<void>;
}

export interface IReviewRepository {
  getAllStates(): Promise<ReviewState[]>;
  getStateByWordId(wordId: string): Promise<ReviewState | null>;
  saveState(state: ReviewState): Promise<ReviewState>;
  deleteStateByWordId(wordId: string): Promise<void>;
  getLogs(): Promise<ReviewLog[]>;
  addLog(log: ReviewLog): Promise<ReviewLog>;
  deleteLogsByWordId(wordId: string): Promise<void>;
  getGoals(): Promise<LearningGoals | null>;
  saveGoals(goals: LearningGoals): Promise<LearningGoals>;
}

export interface LexoraRepositories {
  words: IWordRepository;
  collections: ICollectionRepository;
  wordCollections: IWordCollectionRepository;
  sources: ISourceRepository;
  wordSources: IWordSourceRepository;
  documents: IDocumentRepository;
  profile: IProfileRepository;
  metadata: IMetadataRepository;
  backup: IBackupRepository;
  reviews: IReviewRepository;
}

export const LEXORA_SCHEMA_VERSION = 2;
export * from "./sync";
