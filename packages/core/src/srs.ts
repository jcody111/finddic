import type {
  LearningGoals,
  LearningStatus,
  ReviewIntervalPreview,
  ReviewLog,
  ReviewQueueSummary,
  ReviewRating,
  ReviewState,
  WordWithRelations,
} from "@lexora/types";
import { createId, toDateKey } from "@lexora/utils";

export const DEFAULT_DAILY_TARGET = 10;
const DAY_MS = 24 * 60 * 60 * 1000;
const MIN_EASE = 1.3;
const INITIAL_EASE = 2.5;

export function createInitialReviewState(wordId: string, now: Date = new Date()): ReviewState {
  const iso = now.toISOString();
  return {
    wordId,
    easeFactor: INITIAL_EASE,
    intervalDays: 0,
    repetitions: 0,
    lapses: 0,
    dueAt: iso,
    updatedAt: iso,
  };
}

/**
 * Pure, deterministic SM-2 spaced repetition scheduler.
 * Platform-independent so Web and React Native (Expo) share identical review scheduling.
 */
export function scheduleReview(
  current: ReviewState | null,
  wordId: string,
  rating: ReviewRating,
  now: Date = new Date(),
): {
  nextState: ReviewState;
  suggestedStatus: LearningStatus;
  log: ReviewLog;
} {
  const base = current ?? createInitialReviewState(wordId, now);
  let ease = base.easeFactor;
  let reps = base.repetitions;
  let interval = base.intervalDays;
  let lapses = base.lapses;
  let dueMs: number;

  if (rating === "again") {
    reps = 0;
    lapses += 1;
    ease = Math.max(MIN_EASE, +(ease - 0.2).toFixed(2));
    interval = 0;
    // Re-queue in 10 minutes
    dueMs = now.getTime() + 10 * 60 * 1000;
  } else if (rating === "hard") {
    ease = Math.max(MIN_EASE, +(ease - 0.15).toFixed(2));
    if (reps === 0) {
      interval = 1;
    } else if (reps === 1) {
      interval = 3;
    } else {
      interval = Math.max(1, Math.round(interval * 1.2));
    }
    reps += 1;
    dueMs = now.getTime() + interval * DAY_MS;
  } else if (rating === "good") {
    if (reps === 0) {
      interval = 1;
    } else if (reps === 1) {
      interval = 6;
    } else {
      interval = Math.max(1, Math.round(interval * ease));
    }
    reps += 1;
    dueMs = now.getTime() + interval * DAY_MS;
  } else {
    // easy
    ease = +(ease + 0.15).toFixed(2);
    if (reps === 0) {
      interval = 4;
    } else if (reps === 1) {
      interval = 10;
    } else {
      interval = Math.max(4, Math.round(interval * ease * 1.3));
    }
    reps += 1;
    dueMs = now.getTime() + interval * DAY_MS;
  }

  const reviewedIso = now.toISOString();
  const nextState: ReviewState = {
    wordId,
    easeFactor: ease,
    intervalDays: interval,
    repetitions: reps,
    lapses,
    dueAt: new Date(dueMs).toISOString(),
    lastReviewedAt: reviewedIso,
    lastRating: rating,
    updatedAt: reviewedIso,
  };

  let suggestedStatus: LearningStatus;
  if (rating === "again" || interval < 1) {
    suggestedStatus = "learning";
  } else if (interval >= 10 || (reps >= 2 && rating === "easy")) {
    suggestedStatus = "known";
  } else {
    suggestedStatus = "learning";
  }

  const log: ReviewLog = {
    id: createId("rlog"),
    wordId,
    rating,
    reviewedAt: reviewedIso,
    previousIntervalDays: base.intervalDays,
    nextIntervalDays: interval,
  };

  return { nextState, suggestedStatus, log };
}

export function previewIntervals(
  current: ReviewState | null,
  wordId: string,
  now: Date = new Date(),
): Record<ReviewRating, ReviewIntervalPreview> {
  const ratings: ReviewRating[] = ["again", "hard", "good", "easy"];
  const result = {} as Record<ReviewRating, ReviewIntervalPreview>;
  for (const rating of ratings) {
    const { nextState } = scheduleReview(current, wordId, rating, now);
    result[rating] = {
      rating,
      intervalDays: nextState.intervalDays,
      dueAt: nextState.dueAt,
    };
  }
  return result;
}

export function isWordDueForReview(
  word: WordWithRelations,
  state: ReviewState | undefined,
  now: Date = new Date(),
): boolean {
  if (!state) {
    // Words marked "known" without a review schedule don't flood the initial queue
    return word.learningStatus !== "known";
  }
  return new Date(state.dueAt).getTime() <= now.getTime();
}

export function buildReviewQueue(
  words: WordWithRelations[],
  states: ReviewState[],
  options?: { collectionId?: string | "all"; includeAll?: boolean; now?: Date },
): WordWithRelations[] {
  const now = options?.now ?? new Date();
  const collectionId = options?.collectionId ?? "all";
  const stateMap = new Map(states.map((s) => [s.wordId, s]));

  const scoped = words.filter((w) =>
    collectionId === "all" ? true : w.collectionIds.includes(collectionId),
  );

  const list = options?.includeAll
    ? scoped
    : scoped.filter((w) => isWordDueForReview(w, stateMap.get(w.id), now));

  return [...list].sort((a, b) => {
    const sa = stateMap.get(a.id);
    const sb = stateMap.get(b.id);
    if (sa && sb) return sa.dueAt.localeCompare(sb.dueAt);
    if (sa && !sb) return -1;
    if (!sa && sb) return 1;
    // Unreviewed new/learning words first
    return a.createdAt.localeCompare(b.createdAt);
  });
}

export function computeStreakDays(logs: ReviewLog[], now: Date = new Date()): number {
  if (logs.length === 0) return 0;
  const activeDays = new Set(logs.map((l) => toDateKey(l.reviewedAt)));
  const cursor = new Date(now);
  // Allow streak to continue if user hasn't reviewed today yet but reviewed yesterday
  if (!activeDays.has(toDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!activeDays.has(toDateKey(cursor))) {
      return 0;
    }
  }

  let streak = 0;
  while (activeDays.has(toDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function computeReviewSummary(
  words: WordWithRelations[],
  states: ReviewState[],
  logs: ReviewLog[],
  goals: LearningGoals | null,
  now: Date = new Date(),
): ReviewQueueSummary {
  const dailyTarget = goals?.dailyTarget ?? DEFAULT_DAILY_TARGET;
  const todayKey = toDateKey(now);
  const reviewedToday = logs.filter((l) => toDateKey(l.reviewedAt) === todayKey).length;
  const dueCount = buildReviewQueue(words, states, { now }).length;
  const successfulReviews = logs.filter((l) => l.rating !== "again").length;
  const retentionRate =
    logs.length > 0 ? Math.round((successfulReviews / logs.length) * 100) : 0;
  const masteredCount = words.filter((w) => w.learningStatus === "known").length;

  return {
    dueCount,
    reviewedToday,
    dailyTarget,
    goalMet: reviewedToday >= dailyTarget,
    streakDays: computeStreakDays(logs, now),
    totalReviews: logs.length,
    retentionRate,
    masteredCount,
  };
}

export function formatIntervalShort(intervalDays: number, locale: "en" | "fa" = "en"): string {
  if (intervalDays <= 0) {
    return locale === "fa" ? "۱۰ دقیقه" : "10m";
  }
  if (intervalDays < 30) {
    return locale === "fa" ? `${intervalDays} روز` : `${intervalDays}d`;
  }
  const months = Math.round(intervalDays / 30);
  return locale === "fa" ? `${months} ماه` : `${months}mo`;
}
