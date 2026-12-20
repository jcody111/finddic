import { LEXORA_SCHEMA_VERSION, type LexoraRepositories } from "@lexora/database";
import type {
  Collection,
  CollectionFilterOptions,
  CollectionWithStats,
  CreateCollectionInput,
  CreateDocumentInput,
  CreateSourceInput,
  DashboardSummary,
  DocumentEntity,
  GlobalSearchResults,
  LearningGoals,
  LexoraBackupPayload,
  QuickAddResult,
  QuickAddWordInput,
  ReviewLog,
  ReviewRating,
  ReviewState,
  Source,
  SourceWithStats,
  UpdateCollectionInput,
  UpdateDocumentInput,
  UpdateSourceInput,
  UpdateWordInput,
  UserProfile,
  Word,
  WordCollection,
  WordFilterOptions,
  WordSource,
  WordWithRelations,
} from "@lexora/types";
import {
  createId,
  normalizeTags,
  normalizeTerm,
  nowIso,
  stripHtml,
  toDateKey,
  wordsToAnkiTsv,
  wordsToCsv,
} from "@lexora/utils";
import {
  createCollectionInputSchema,
  createDocumentInputSchema,
  createSourceInputSchema,
  learningGoalsSchema,
  lexoraBackupPayloadSchema,
  quickAddWordInputSchema,
  updateCollectionInputSchema,
  updateDocumentInputSchema,
  updateWordInputSchema,
  userProfileSchema,
} from "@lexora/validation";

import { scheduleReview } from "./srs";

export interface LexoraSnapshot {
  words: WordWithRelations[];
  collections: CollectionWithStats[];
  sources: SourceWithStats[];
  documents: DocumentEntity[];
  profile: UserProfile | null;
  reviewStates: ReviewState[];
  reviewLogs: ReviewLog[];
  learningGoals: LearningGoals | null;
}

export class LexoraService {
  constructor(private readonly repos: LexoraRepositories) {}

  // ---------- Hydration helpers ----------

  private hydrateWords(
    words: Word[],
    wordCollections: WordCollection[],
    wordSources: WordSource[],
    sources: Source[],
  ): WordWithRelations[] {
    const sourceMap = new Map(sources.map((s) => [s.id, s]));
    const colsByWord = new Map<string, string[]>();
    for (const wc of wordCollections) {
      const list = colsByWord.get(wc.wordId) ?? [];
      list.push(wc.collectionId);
      colsByWord.set(wc.wordId, list);
    }

    const srcsByWord = new Map<string, Array<WordSource & { source?: Source }>>();
    for (const ws of wordSources) {
      const list = srcsByWord.get(ws.wordId) ?? [];
      list.push({ ...ws, source: sourceMap.get(ws.sourceId) });
      srcsByWord.set(ws.wordId, list);
    }

    return words.map((word) => ({
      ...word,
      collectionIds: colsByWord.get(word.id) ?? [],
      sources: (srcsByWord.get(word.id) ?? []).sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt),
      ),
    }));
  }

  private hydrateCollections(
    collections: Collection[],
    words: Word[],
    wordCollections: WordCollection[],
  ): CollectionWithStats[] {
    const wordMap = new Map(words.map((w) => [w.id, w]));
    const statsByCol = new Map<
      string,
      { wordCount: number; knownCount: number; learningCount: number; newCount: number }
    >();

    for (const wc of wordCollections) {
      const word = wordMap.get(wc.wordId);
      if (!word) continue;
      const stats = statsByCol.get(wc.collectionId) ?? {
        wordCount: 0,
        knownCount: 0,
        learningCount: 0,
        newCount: 0,
      };
      stats.wordCount++;
      if (word.learningStatus === "known") stats.knownCount++;
      else if (word.learningStatus === "learning") stats.learningCount++;
      else stats.newCount++;
      statsByCol.set(wc.collectionId, stats);
    }

    return collections.map((c) => {
      const s = statsByCol.get(c.id) ?? {
        wordCount: 0,
        knownCount: 0,
        learningCount: 0,
        newCount: 0,
      };
      return { ...c, ...s };
    });
  }

  private hydrateSources(sources: Source[], wordSources: WordSource[]): SourceWithStats[] {
    const countMap = new Map<string, Set<string>>();
    for (const ws of wordSources) {
      const set = countMap.get(ws.sourceId) ?? new Set<string>();
      set.add(ws.wordId);
      countMap.set(ws.sourceId, set);
    }
    return sources.map((s) => ({
      ...s,
      wordCount: countMap.get(s.id)?.size ?? 0,
    }));
  }

  async getSnapshot(): Promise<LexoraSnapshot> {
    const [
      words,
      collections,
      wordCollections,
      sources,
      wordSources,
      documents,
      profile,
      reviewStates,
      reviewLogs,
      learningGoals,
    ] = await Promise.all([
      this.repos.words.getAll(),
      this.repos.collections.getAll(),
      this.repos.wordCollections.getAll(),
      this.repos.sources.getAll(),
      this.repos.wordSources.getAll(),
      this.repos.documents.getAll(),
      this.repos.profile.get(),
      this.repos.reviews.getAllStates(),
      this.repos.reviews.getLogs(),
      this.repos.reviews.getGoals(),
    ]);

    return {
      words: this.hydrateWords(words, wordCollections, wordSources, sources).sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt),
      ),
      collections: this.hydrateCollections(collections, words, wordCollections).sort((a, b) =>
        b.updatedAt.localeCompare(a.updatedAt),
      ),
      sources: this.hydrateSources(sources, wordSources).sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt),
      ),
      documents: documents.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
      profile,
      reviewStates,
      reviewLogs: reviewLogs.sort((a, b) => b.reviewedAt.localeCompare(a.reviewedAt)),
      learningGoals,
    };
  }

  // ---------- Words ----------

  async findDuplicateWord(term: string): Promise<WordWithRelations | null> {
    const normalized = normalizeTerm(term);
    if (!normalized) return null;
    const existing = await this.repos.words.getByNormalizedTerm(normalized);
    if (!existing) return null;
    return this.getWordById(existing.id);
  }

  async getWordById(id: string): Promise<WordWithRelations | null> {
    const word = await this.repos.words.getById(id);
    if (!word) return null;
    const [wc, ws, sources] = await Promise.all([
      this.repos.wordCollections.getByWordId(id),
      this.repos.wordSources.getByWordId(id),
      this.repos.sources.getAll(),
    ]);
    return this.hydrateWords([word], wc, ws, sources)[0] ?? null;
  }

  async quickAddWord(rawInput: QuickAddWordInput): Promise<QuickAddResult> {
    const input = quickAddWordInputSchema.parse(rawInput);
    const trimmedTerm = input.term.trim();
    const normalized = normalizeTerm(trimmedTerm);
    const now = nowIso();

    let sourceId = input.sourceId;
    if (!sourceId && input.newSource) {
      const createdSource = await this.createSource(input.newSource);
      sourceId = createdSource.id;
    }

    const existing = await this.repos.words.getByNormalizedTerm(normalized);
    let targetWord: Word;
    let isDuplicate = false;

    if (existing) {
      isDuplicate = true;
      const mergedTags = normalizeTags([...existing.tags, ...(input.tags ?? [])]);
      const patch: Partial<Word> = {
        translation: existing.translation || input.translation || undefined,
        definition: existing.definition || input.definition || undefined,
        pronunciation: existing.pronunciation || input.pronunciation || undefined,
        exampleSentence: existing.exampleSentence || input.exampleSentence || undefined,
        personalNotes: input.personalNotes
          ? existing.personalNotes
            ? `${existing.personalNotes}\n${input.personalNotes}`
            : input.personalNotes
          : existing.personalNotes,
        tags: mergedTags,
        updatedAt: now,
      };
      targetWord = await this.repos.words.update(existing.id, patch);
    } else {
      const newWord: Word = {
        id: createId("word"),
        term: trimmedTerm,
        normalizedTerm: normalized,
        translation: input.translation || undefined,
        definition: input.definition || undefined,
        pronunciation: input.pronunciation || undefined,
        exampleSentence: input.exampleSentence || undefined,
        personalNotes: input.personalNotes || undefined,
        learningStatus: input.learningStatus ?? "new",
        tags: normalizeTags(input.tags),
        createdAt: now,
        updatedAt: now,
      };
      targetWord = await this.repos.words.create(newWord);
    }

    let linkedNewCollection = false;
    const existingColLinks = await this.repos.wordCollections.getByWordId(targetWord.id);
    const existingColIds = new Set(existingColLinks.map((l) => l.collectionId));
    for (const collectionId of input.collectionIds ?? []) {
      if (!existingColIds.has(collectionId)) {
        await this.repos.wordCollections.link({
          id: createId("wc"),
          wordId: targetWord.id,
          collectionId,
          createdAt: now,
        });
        await this.repos.collections.update(collectionId, { updatedAt: now }).catch(() => {});
        linkedNewCollection = true;
      }
    }

    let linkedNewSource = false;
    if (sourceId) {
      const existingSourceLinks = await this.repos.wordSources.getByWordId(targetWord.id);
      const exactMatch = existingSourceLinks.find(
        (l) =>
          l.sourceId === sourceId &&
          (l.originalSentence ?? "") === (input.originalSentence ?? "") &&
          (l.pageNumber ?? null) === (input.pageNumber ?? null),
      );
      if (!exactMatch) {
        await this.repos.wordSources.create({
          id: createId("ws"),
          wordId: targetWord.id,
          sourceId,
          originalSentence: input.originalSentence || undefined,
          pageNumber: input.pageNumber,
          createdAt: now,
        });
        linkedNewSource = true;
      }
    }

    const hydrated = await this.getWordById(targetWord.id);
    if (!hydrated) {
      throw new Error("Failed to load saved word");
    }
    return {
      word: hydrated,
      isDuplicate,
      linkedNewCollection,
      linkedNewSource,
    };
  }

  async updateWord(id: string, rawPatch: UpdateWordInput): Promise<WordWithRelations> {
    const patch = updateWordInputSchema.parse(rawPatch);
    const existing = await this.repos.words.getById(id);
    if (!existing) throw new Error("Word not found");

    const now = nowIso();
    const nextTerm = patch.term !== undefined ? patch.term.trim() : existing.term;
    const nextNormalized = normalizeTerm(nextTerm);

    if (nextNormalized !== existing.normalizedTerm) {
      const collision = await this.repos.words.getByNormalizedTerm(nextNormalized);
      if (collision && collision.id !== id) {
        throw new Error(`Another word with term "${collision.term}" already exists.`);
      }
    }

    await this.repos.words.update(id, {
      ...patch,
      term: nextTerm,
      normalizedTerm: nextNormalized,
      tags: patch.tags !== undefined ? normalizeTags(patch.tags) : existing.tags,
      updatedAt: now,
    });

    const hydrated = await this.getWordById(id);
    if (!hydrated) throw new Error("Word not found after update");
    return hydrated;
  }

  async deleteWord(id: string): Promise<void> {
    await Promise.all([
      this.repos.wordCollections.deleteByWordId(id),
      this.repos.wordSources.deleteByWordId(id),
      this.repos.reviews.deleteStateByWordId(id),
      this.repos.reviews.deleteLogsByWordId(id),
    ]);
    await this.repos.words.delete(id);
  }

  // ---------- Phase 3: Spaced Repetition Reviews & Goals ----------

  async submitWordReview(
    wordId: string,
    rating: ReviewRating,
    now: Date = new Date(),
  ): Promise<{ word: WordWithRelations; state: ReviewState; log: ReviewLog }> {
    const existingWord = await this.repos.words.getById(wordId);
    if (!existingWord) throw new Error("Word not found");

    const currentState = await this.repos.reviews.getStateByWordId(wordId);
    const { nextState, suggestedStatus, log } = scheduleReview(
      currentState,
      wordId,
      rating,
      now,
    );

    await Promise.all([
      this.repos.reviews.saveState(nextState),
      this.repos.reviews.addLog(log),
    ]);

    if (existingWord.learningStatus !== suggestedStatus) {
      await this.repos.words.update(wordId, {
        learningStatus: suggestedStatus,
        updatedAt: now.toISOString(),
      });
    }

    const hydrated = await this.getWordById(wordId);
    if (!hydrated) throw new Error("Word not found after review");
    return { word: hydrated, state: nextState, log };
  }

  async updateDailyGoal(dailyTarget: number): Promise<LearningGoals> {
    const goals = learningGoalsSchema.parse({
      dailyTarget: Math.round(dailyTarget),
      updatedAt: nowIso(),
    });
    return this.repos.reviews.saveGoals(goals);
  }

  async linkWordToCollection(wordId: string, collectionId: string): Promise<void> {
    const existing = await this.repos.wordCollections.getByWordId(wordId);
    if (existing.some((l) => l.collectionId === collectionId)) return;
    const now = nowIso();
    await this.repos.wordCollections.link({
      id: createId("wc"),
      wordId,
      collectionId,
      createdAt: now,
    });
    await this.repos.collections.update(collectionId, { updatedAt: now }).catch(() => {});
  }

  async unlinkWordFromCollection(wordId: string, collectionId: string): Promise<void> {
    await this.repos.wordCollections.unlink(wordId, collectionId);
  }

  async addWordSourceContext(params: {
    wordId: string;
    sourceId?: string;
    newSource?: CreateSourceInput;
    originalSentence?: string;
    pageNumber?: number;
  }): Promise<WordSource> {
    let sourceId = params.sourceId;
    if (!sourceId && params.newSource) {
      const src = await this.createSource(params.newSource);
      sourceId = src.id;
    }
    if (!sourceId) {
      throw new Error("A source is required");
    }
    const now = nowIso();
    const link = await this.repos.wordSources.create({
      id: createId("ws"),
      wordId: params.wordId,
      sourceId,
      originalSentence: params.originalSentence?.trim() || undefined,
      pageNumber: params.pageNumber,
      createdAt: now,
    });
    await this.repos.words.update(params.wordId, { updatedAt: now }).catch(() => {});
    return link;
  }

  async removeWordSourceContext(wordSourceId: string): Promise<void> {
    await this.repos.wordSources.delete(wordSourceId);
  }

  // ---------- Collections ----------

  async createCollection(rawInput: CreateCollectionInput): Promise<Collection> {
    const input = createCollectionInputSchema.parse(rawInput);
    const now = nowIso();
    return this.repos.collections.create({
      id: createId("col"),
      title: input.title,
      description: input.description || undefined,
      sourceType: input.sourceType,
      cover: input.cover || undefined,
      color: input.color || "#4F46E5",
      tags: normalizeTags(input.tags),
      createdAt: now,
      updatedAt: now,
    });
  }

  async updateCollection(id: string, rawPatch: UpdateCollectionInput): Promise<Collection> {
    const patch = updateCollectionInputSchema.parse(rawPatch);
    const existing = await this.repos.collections.getById(id);
    if (!existing) throw new Error("Collection not found");
    return this.repos.collections.update(id, {
      ...patch,
      tags: patch.tags !== undefined ? normalizeTags(patch.tags) : existing.tags,
      updatedAt: nowIso(),
    });
  }

  async deleteCollection(id: string): Promise<void> {
    await this.repos.wordCollections.deleteByCollectionId(id);
    await this.repos.collections.delete(id);
  }

  // ---------- Sources ----------

  async createSource(rawInput: CreateSourceInput): Promise<Source> {
    const input = createSourceInputSchema.parse(rawInput);
    const now = nowIso();
    return this.repos.sources.create({
      id: createId("src"),
      title: input.title,
      type: input.type,
      author: input.author || undefined,
      url: input.url || undefined,
      description: input.description || undefined,
      fileId: input.fileId || undefined,
      createdAt: now,
      updatedAt: now,
    });
  }

  async updateSource(id: string, rawPatch: UpdateSourceInput): Promise<Source> {
    const existing = await this.repos.sources.getById(id);
    if (!existing) throw new Error("Source not found");
    return this.repos.sources.update(id, {
      ...rawPatch,
      updatedAt: nowIso(),
    });
  }

  async deleteSource(id: string): Promise<void> {
    await this.repos.wordSources.deleteBySourceId(id);
    await this.repos.sources.delete(id);
  }

  // ---------- Documents ----------

  async createDocument(rawInput: CreateDocumentInput): Promise<DocumentEntity> {
    const input = createDocumentInputSchema.parse(rawInput);
    const now = nowIso();
    return this.repos.documents.create({
      id: createId("doc"),
      title: input.title,
      type: input.type ?? "note",
      content: input.content,
      plainText: input.plainText ?? stripHtml(input.content),
      sourceId: input.sourceId || undefined,
      createdAt: now,
      updatedAt: now,
    });
  }

  async updateDocument(id: string, rawPatch: UpdateDocumentInput): Promise<DocumentEntity> {
    const patch = updateDocumentInputSchema.parse(rawPatch);
    const existing = await this.repos.documents.getById(id);
    if (!existing) throw new Error("Document not found");
    return this.repos.documents.update(id, {
      ...patch,
      plainText:
        patch.plainText ??
        (patch.content !== undefined ? stripHtml(patch.content) : existing.plainText),
      updatedAt: nowIso(),
    });
  }

  async deleteDocument(id: string): Promise<void> {
    await this.repos.documents.delete(id);
  }

  // ---------- Profile ----------

  async saveProfile(input: Omit<UserProfile, "id" | "createdAt" | "updatedAt">): Promise<UserProfile> {
    const existing = await this.repos.profile.get();
    const now = nowIso();
    const profile: UserProfile = userProfileSchema.parse({
      id: existing?.id ?? "local-profile",
      displayName: input.displayName.trim() || "Reader",
      avatar: input.avatar || undefined,
      coverImage: input.coverImage || undefined,
      bio: input.bio?.trim() || undefined,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    });
    return this.repos.profile.save(profile);
  }

  // ---------- Pure filtering, sorting, search & summary helpers ----------

  static filterWords(
    words: WordWithRelations[],
    options: WordFilterOptions,
  ): WordWithRelations[] {
    const query = (options.query ?? "").trim().toLowerCase();
    const status = options.status ?? "all";
    const collectionId = options.collectionId ?? "all";
    const sourceId = options.sourceId ?? "all";
    const tag = options.tag ?? "all";
    const sort = options.sort ?? "newest";

    const filtered = words.filter((word) => {
      if (status !== "all" && word.learningStatus !== status) return false;
      if (collectionId !== "all" && !word.collectionIds.includes(collectionId)) return false;
      if (sourceId !== "all" && !word.sources.some((s) => s.sourceId === sourceId)) return false;
      if (tag !== "all" && !word.tags.some((t) => t.toLowerCase() === tag.toLowerCase())) {
        return false;
      }
      if (query) {
        const haystack = [
          word.term,
          word.translation ?? "",
          word.definition ?? "",
          word.exampleSentence ?? "",
          word.personalNotes ?? "",
          ...word.tags,
          ...word.sources.map((s) => s.originalSentence ?? ""),
          ...word.sources.map((s) => s.source?.title ?? ""),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      switch (sort) {
        case "oldest":
          return a.createdAt.localeCompare(b.createdAt);
        case "alphabetical":
          return a.term.localeCompare(b.term);
        case "alphabetical-desc":
          return b.term.localeCompare(a.term);
        case "updated":
          return b.updatedAt.localeCompare(a.updatedAt);
        case "newest":
        default:
          return b.createdAt.localeCompare(a.createdAt);
      }
    });
  }

  static filterCollections(
    collections: CollectionWithStats[],
    options: CollectionFilterOptions,
  ): CollectionWithStats[] {
    const query = (options.query ?? "").trim().toLowerCase();
    const sourceType = options.sourceType ?? "all";
    const tag = options.tag ?? "all";
    const sort = options.sort ?? "updated";

    const filtered = collections.filter((col) => {
      if (sourceType !== "all" && col.sourceType !== sourceType) return false;
      if (tag !== "all" && !col.tags.some((t) => t.toLowerCase() === tag.toLowerCase())) {
        return false;
      }
      if (query) {
        const haystack = [col.title, col.description ?? "", ...col.tags]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      switch (sort) {
        case "newest":
          return b.createdAt.localeCompare(a.createdAt);
        case "alphabetical":
          return a.title.localeCompare(b.title);
        case "word-count":
          return b.wordCount - a.wordCount;
        case "updated":
        default:
          return b.updatedAt.localeCompare(a.updatedAt);
      }
    });
  }

  static searchAll(snapshot: LexoraSnapshot, rawQuery: string): GlobalSearchResults {
    const query = rawQuery.trim().toLowerCase();
    if (!query) {
      return { words: [], collections: [], sources: [], documents: [] };
    }

    const words = LexoraService.filterWords(snapshot.words, { query, sort: "newest" }).slice(
      0,
      8,
    );
    const collections = LexoraService.filterCollections(snapshot.collections, {
      query,
      sort: "updated",
    }).slice(0, 6);
    const sources = snapshot.sources
      .filter((s) =>
        [s.title, s.author ?? "", s.description ?? "", s.type]
          .join(" ")
          .toLowerCase()
          .includes(query),
      )
      .slice(0, 6);
    const documents = snapshot.documents
      .filter((d) =>
        [d.title, d.plainText ?? stripHtml(d.content)].join(" ").toLowerCase().includes(query),
      )
      .slice(0, 6);

    return { words, collections, sources, documents };
  }

  static computeDashboard(
    snapshot: LexoraSnapshot,
    locale: "en" | "fa" = "en",
  ): DashboardSummary {
    const statusBreakdown = { new: 0, learning: 0, known: 0 };
    for (const w of snapshot.words) {
      statusBreakdown[w.learningStatus]++;
    }

    const today = new Date();
    const dayCounts = new Map<string, number>();
    for (const w of snapshot.words) {
      const key = toDateKey(w.createdAt);
      dayCounts.set(key, (dayCounts.get(key) ?? 0) + 1);
    }

    const dailyActivity: DashboardSummary["dailyActivity"] = [];
    let wordsAddedThisWeek = 0;

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = toDateKey(d);
      const count = dayCounts.get(key) ?? 0;
      wordsAddedThisWeek += count;
      let label: string;
      try {
        label = new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : "en-US", {
          weekday: "short",
        }).format(d);
      } catch {
        label = key.slice(5);
      }
      dailyActivity.push({ date: key, label, count });
    }

    return {
      totalWords: snapshot.words.length,
      totalCollections: snapshot.collections.length,
      totalSources: snapshot.sources.length,
      totalDocuments: snapshot.documents.length,
      statusBreakdown,
      wordsAddedThisWeek,
      recentCollections: snapshot.collections.slice(0, 4),
      recentWords: snapshot.words.slice(0, 6),
      dailyActivity,
    };
  }

  // ---------- Export & Import ----------

  async exportJsonBackup(): Promise<LexoraBackupPayload> {
    const data = await this.repos.backup.exportAll();
    return {
      schemaVersion: LEXORA_SCHEMA_VERSION,
      exportedAt: nowIso(),
      app: "lexora",
      data,
    };
  }

  async importJsonBackup(
    rawPayload: unknown,
    mode: "merge" | "replace" = "merge",
  ): Promise<{ wordsCount: number; collectionsCount: number; sourcesCount: number }> {
    const parsed = lexoraBackupPayloadSchema.parse(rawPayload);
    await this.repos.backup.importAll(parsed.data, mode);
    return {
      wordsCount: parsed.data.words.length,
      collectionsCount: parsed.data.collections.length,
      sourcesCount: parsed.data.sources.length,
    };
  }

  async exportWordsCsv(): Promise<string> {
    const snapshot = await this.getSnapshot();
    const colMap = new Map(snapshot.collections.map((c) => [c.id, c.title]));
    const srcMap = new Map(snapshot.sources.map((s) => [s.id, s]));
    return wordsToCsv(snapshot.words, colMap, srcMap);
  }

  async exportWordsAnkiTsv(): Promise<string> {
    const snapshot = await this.getSnapshot();
    const srcMap = new Map(snapshot.sources.map((s) => [s.id, s]));
    return wordsToAnkiTsv(snapshot.words, srcMap);
  }

  async clearAllData(): Promise<void> {
    await this.repos.backup.clearAll();
  }
}

export * from "./seed";
export * from "./memory-repositories";
export * from "./srs";
export * from "./extractor";
export * from "./ai-provider";
