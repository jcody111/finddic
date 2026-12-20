export type LearningStatus = "new" | "learning" | "known";

export type SourceType =
  | "book"
  | "pdf"
  | "article"
  | "music"
  | "podcast"
  | "video"
  | "website"
  | "manual"
  | "other";

export type Locale = "en" | "fa";

export type ThemeMode = "light" | "dark" | "system";

export type DocumentType = "note" | "article" | "excerpt" | "transcript" | "other";

export interface Word {
  id: string;
  term: string;
  normalizedTerm: string;
  translation?: string;
  definition?: string;
  pronunciation?: string;
  exampleSentence?: string;
  personalNotes?: string;
  learningStatus: LearningStatus;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Collection {
  id: string;
  title: string;
  description?: string;
  sourceType: SourceType;
  cover?: string;
  color?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface WordCollection {
  id: string;
  wordId: string;
  collectionId: string;
  createdAt: string;
}

export interface Source {
  id: string;
  title: string;
  type: SourceType;
  author?: string;
  url?: string;
  description?: string;
  fileId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WordSource {
  id: string;
  wordId: string;
  sourceId: string;
  originalSentence?: string;
  pageNumber?: number;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  displayName: string;
  avatar?: string;
  coverImage?: string;
  bio?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentEntity {
  id: string;
  title: string;
  type: DocumentType;
  content: string;
  plainText?: string;
  sourceId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoredFileMeta {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  sourceId?: string;
  createdAt: string;
}

export interface WordWithRelations extends Word {
  collectionIds: string[];
  sources: Array<WordSource & { source?: Source }>;
}

export interface CollectionWithStats extends Collection {
  wordCount: number;
  knownCount: number;
  learningCount: number;
  newCount: number;
}

export interface SourceWithStats extends Source {
  wordCount: number;
}

export interface DashboardSummary {
  totalWords: number;
  totalCollections: number;
  totalSources: number;
  totalDocuments: number;
  statusBreakdown: {
    new: number;
    learning: number;
    known: number;
  };
  wordsAddedThisWeek: number;
  recentCollections: CollectionWithStats[];
  recentWords: WordWithRelations[];
  dailyActivity: Array<{
    date: string;
    label: string;
    count: number;
  }>;
}

export interface GlobalSearchResults {
  words: WordWithRelations[];
  collections: CollectionWithStats[];
  sources: SourceWithStats[];
  documents: DocumentEntity[];
}

export interface LexoraBackupPayload {
  schemaVersion: number;
  exportedAt: string;
  app: "lexora";
  data: {
    words: Word[];
    collections: Collection[];
    wordCollections: WordCollection[];
    sources: Source[];
    wordSources: WordSource[];
    documents: DocumentEntity[];
    profile: UserProfile | null;
    reviewStates?: ReviewState[];
    reviewLogs?: ReviewLog[];
    learningGoals?: LearningGoals | null;
  };
}

export interface QuickAddWordInput {
  term: string;
  translation?: string;
  definition?: string;
  pronunciation?: string;
  exampleSentence?: string;
  personalNotes?: string;
  learningStatus?: LearningStatus;
  tags?: string[];
  collectionIds?: string[];
  sourceId?: string;
  newSource?: {
    title: string;
    type: SourceType;
    author?: string;
    url?: string;
    description?: string;
    fileId?: string;
  };
  originalSentence?: string;
  pageNumber?: number;
}

export interface CreateCollectionInput {
  title: string;
  description?: string;
  sourceType: SourceType;
  cover?: string;
  color?: string;
  tags?: string[];
}

export interface UpdateCollectionInput {
  title?: string;
  description?: string;
  sourceType?: SourceType;
  cover?: string;
  color?: string;
  tags?: string[];
}

export interface CreateSourceInput {
  title: string;
  type: SourceType;
  author?: string;
  url?: string;
  description?: string;
  fileId?: string;
}

export interface UpdateSourceInput {
  title?: string;
  type?: SourceType;
  author?: string;
  url?: string;
  description?: string;
  fileId?: string;
}

export interface UpdateWordInput {
  term?: string;
  translation?: string;
  definition?: string;
  pronunciation?: string;
  exampleSentence?: string;
  personalNotes?: string;
  learningStatus?: LearningStatus;
  tags?: string[];
}

export interface CreateDocumentInput {
  title: string;
  type?: DocumentType;
  content: string;
  plainText?: string;
  sourceId?: string;
}

export interface UpdateDocumentInput {
  title?: string;
  type?: DocumentType;
  content?: string;
  plainText?: string;
  sourceId?: string;
}

export type WordSortOption =
  | "newest"
  | "oldest"
  | "alphabetical"
  | "alphabetical-desc"
  | "updated";

export type CollectionSortOption =
  | "updated"
  | "newest"
  | "alphabetical"
  | "word-count";

export interface WordFilterOptions {
  query?: string;
  status?: LearningStatus | "all";
  collectionId?: string | "all";
  sourceId?: string | "all";
  tag?: string | "all";
  sort?: WordSortOption;
}

export interface CollectionFilterOptions {
  query?: string;
  sourceType?: SourceType | "all";
  tag?: string | "all";
  sort?: CollectionSortOption;
}

export interface QuickAddResult {
  word: WordWithRelations;
  isDuplicate: boolean;
  linkedNewCollection: boolean;
  linkedNewSource: boolean;
}

// ---------- Phase 3: Spaced Repetition & Learning ----------

export type ReviewRating = "again" | "hard" | "good" | "easy";

export interface ReviewState {
  wordId: string;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  lapses: number;
  dueAt: string;
  lastReviewedAt?: string;
  lastRating?: ReviewRating;
  updatedAt: string;
}

export interface ReviewLog {
  id: string;
  wordId: string;
  rating: ReviewRating;
  reviewedAt: string;
  previousIntervalDays: number;
  nextIntervalDays: number;
}

export interface LearningGoals {
  dailyTarget: number;
  updatedAt: string;
}

export interface ReviewIntervalPreview {
  rating: ReviewRating;
  intervalDays: number;
  dueAt: string;
}

export interface ReviewQueueSummary {
  dueCount: number;
  reviewedToday: number;
  dailyTarget: number;
  goalMet: boolean;
  streakDays: number;
  totalReviews: number;
  retentionRate: number;
  masteredCount: number;
}

