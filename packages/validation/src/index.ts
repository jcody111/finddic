import { z } from "zod";

export const learningStatusSchema = z.enum(["new", "learning", "known"]);

export const sourceTypeSchema = z.enum([
  "book",
  "pdf",
  "article",
  "music",
  "podcast",
  "video",
  "website",
  "manual",
  "other",
]);

export const documentTypeSchema = z.enum([
  "note",
  "article",
  "excerpt",
  "transcript",
  "other",
]);

export const localeSchema = z.enum(["en", "fa"]);

export const themeModeSchema = z.enum(["light", "dark", "system"]);

const optionalUrlSchema = z
  .string()
  .trim()
  .refine(
    (value) => {
      if (!value) return true;
      return /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(value);
    },
    { message: "Please enter a valid http:// or https:// URL" },
  )
  .optional();

export const wordSchema = z.object({
  id: z.string().min(1),
  term: z.string().trim().min(1, "Word or phrase is required").max(200),
  normalizedTerm: z.string().trim().min(1).max(200),
  translation: z.string().trim().max(500).optional(),
  definition: z.string().trim().max(2000).optional(),
  pronunciation: z.string().trim().max(200).optional(),
  exampleSentence: z.string().trim().max(1000).optional(),
  personalNotes: z.string().trim().max(4000).optional(),
  learningStatus: learningStatusSchema,
  tags: z.array(z.string().trim().min(1).max(50)).default([]),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const collectionSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1, "Collection title is required").max(120),
  description: z.string().trim().max(1000).optional(),
  sourceType: sourceTypeSchema,
  cover: z.string().optional(),
  color: z.string().max(40).optional(),
  tags: z.array(z.string().trim().min(1).max(50)).default([]),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const wordCollectionSchema = z.object({
  id: z.string().min(1),
  wordId: z.string().min(1),
  collectionId: z.string().min(1),
  createdAt: z.string().min(1),
});

export const sourceSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1, "Source title is required").max(200),
  type: sourceTypeSchema,
  author: z.string().trim().max(200).optional(),
  url: optionalUrlSchema,
  description: z.string().trim().max(1000).optional(),
  fileId: z.string().optional(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const wordSourceSchema = z.object({
  id: z.string().min(1),
  wordId: z.string().min(1),
  sourceId: z.string().min(1),
  originalSentence: z.string().trim().max(2000).optional(),
  pageNumber: z.number().int().positive().max(100000).optional(),
  createdAt: z.string().min(1),
});

export const userProfileSchema = z.object({
  id: z.string().min(1),
  displayName: z.string().trim().min(1, "Display name is required").max(80),
  avatar: z.string().optional(),
  coverImage: z.string().optional(),
  bio: z.string().trim().max(400).optional(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const documentSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1, "Document title is required").max(200),
  type: documentTypeSchema,
  content: z.string(),
  plainText: z.string().optional(),
  sourceId: z.string().optional(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const createSourceInputSchema = z.object({
  title: z.string().trim().min(1, "Source title is required").max(200),
  type: sourceTypeSchema,
  author: z.string().trim().max(200).optional(),
  url: optionalUrlSchema,
  description: z.string().trim().max(1000).optional(),
  fileId: z.string().optional(),
});

export const quickAddWordInputSchema = z.object({
  term: z.string().trim().min(1, "Word or phrase is required").max(200),
  translation: z.string().trim().max(500).optional(),
  definition: z.string().trim().max(2000).optional(),
  pronunciation: z.string().trim().max(200).optional(),
  exampleSentence: z.string().trim().max(1000).optional(),
  personalNotes: z.string().trim().max(4000).optional(),
  learningStatus: learningStatusSchema.optional(),
  tags: z.array(z.string().trim().min(1).max(50)).optional(),
  collectionIds: z.array(z.string().min(1)).optional(),
  sourceId: z.string().min(1).optional(),
  newSource: createSourceInputSchema.optional(),
  originalSentence: z.string().trim().max(2000).optional(),
  pageNumber: z.number().int().positive().max(100000).optional(),
});

export const updateWordInputSchema = z.object({
  term: z.string().trim().min(1, "Word or phrase is required").max(200).optional(),
  translation: z.string().trim().max(500).optional(),
  definition: z.string().trim().max(2000).optional(),
  pronunciation: z.string().trim().max(200).optional(),
  exampleSentence: z.string().trim().max(1000).optional(),
  personalNotes: z.string().trim().max(4000).optional(),
  learningStatus: learningStatusSchema.optional(),
  tags: z.array(z.string().trim().min(1).max(50)).optional(),
});

export const createCollectionInputSchema = z.object({
  title: z.string().trim().min(1, "Collection title is required").max(120),
  description: z.string().trim().max(1000).optional(),
  sourceType: sourceTypeSchema,
  cover: z.string().optional(),
  color: z.string().max(40).optional(),
  tags: z.array(z.string().trim().min(1).max(50)).optional(),
});

export const updateCollectionInputSchema = createCollectionInputSchema.partial();

export const createDocumentInputSchema = z.object({
  title: z.string().trim().min(1, "Document title is required").max(200),
  type: documentTypeSchema.optional(),
  content: z.string(),
  plainText: z.string().optional(),
  sourceId: z.string().optional(),
});

export const updateDocumentInputSchema = createDocumentInputSchema.partial();

export const reviewRatingSchema = z.enum(["again", "hard", "good", "easy"]);

export const reviewStateSchema = z.object({
  wordId: z.string().min(1),
  easeFactor: z.number().min(1.3).max(5),
  intervalDays: z.number().min(0),
  repetitions: z.number().int().min(0),
  lapses: z.number().int().min(0),
  dueAt: z.string().min(1),
  lastReviewedAt: z.string().optional(),
  lastRating: reviewRatingSchema.optional(),
  updatedAt: z.string().min(1),
});

export const reviewLogSchema = z.object({
  id: z.string().min(1),
  wordId: z.string().min(1),
  rating: reviewRatingSchema,
  reviewedAt: z.string().min(1),
  previousIntervalDays: z.number().min(0),
  nextIntervalDays: z.number().min(0),
});

export const learningGoalsSchema = z.object({
  dailyTarget: z.number().int().min(1).max(500),
  updatedAt: z.string().min(1),
});

export const lexoraBackupPayloadSchema = z.object({
  schemaVersion: z.number().int().positive(),
  exportedAt: z.string().min(1),
  app: z.literal("lexora"),
  data: z.object({
    words: z.array(wordSchema),
    collections: z.array(collectionSchema),
    wordCollections: z.array(wordCollectionSchema),
    sources: z.array(sourceSchema),
    wordSources: z.array(wordSourceSchema),
    documents: z.array(documentSchema).default([]),
    profile: userProfileSchema.nullable().default(null),
    reviewStates: z.array(reviewStateSchema).optional().default([]),
    reviewLogs: z.array(reviewLogSchema).optional().default([]),
    learningGoals: learningGoalsSchema.nullable().optional().default(null),
  }),
});
