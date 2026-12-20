"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  Eye,
  Flame,
  GraduationCap,
  Layers,
  Plus,
  Quote,
  RotateCcw,
  Sparkles,
  Target,
} from "lucide-react";
import {
  buildReviewQueue,
  computeReviewSummary,
  formatIntervalShort,
  previewIntervals,
} from "@lexora/core";
import type { ReviewRating } from "@lexora/types";
import { useLexoraStore } from "@/store/use-lexora-store";
import { Badge, Button, Card, EmptyState } from "@/components/ui/primitives";
import { SourceIcon } from "@/components/ui/source-icon";
import { StatusBadge } from "@/components/ui/status-badge";
import { PronounceButton } from "@/components/vocabulary/pronounce-button";
import { cn } from "@/lib/utils";

const RATING_ORDER: ReviewRating[] = ["again", "hard", "good", "easy"];

export default function ReviewPage() {
  const t = useTranslations("review");
  const tCommon = useTranslations("common");

  const snapshot = useLexoraStore((s) => s.snapshot);
  const locale = useLexoraStore((s) => s.locale);
  const submitReview = useLexoraStore((s) => s.submitReview);
  const openQuickAdd = useLexoraStore((s) => s.openQuickAdd);

  const [collectionId, setCollectionId] = useState<string>("all");
  const [practiceAll, setPracticeAll] = useState(false);
  const [sessionQueueIds, setSessionQueueIds] = useState<string[] | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [showContext, setShowContext] = useState(false);
  const [sessionReviewed, setSessionReviewed] = useState(0);
  const [ratingBusy, setRatingBusy] = useState(false);

  const wordMap = useMemo(
    () => new Map(snapshot.words.map((w) => [w.id, w])),
    [snapshot.words],
  );
  const stateMap = useMemo(
    () => new Map(snapshot.reviewStates.map((s) => [s.wordId, s])),
    [snapshot.reviewStates],
  );

  const summary = useMemo(
    () =>
      computeReviewSummary(
        snapshot.words,
        snapshot.reviewStates,
        snapshot.reviewLogs,
        snapshot.learningGoals,
      ),
    [snapshot.words, snapshot.reviewStates, snapshot.reviewLogs, snapshot.learningGoals],
  );

  // Build initial queue when collection filter or mode changes
  const computedQueue = useMemo(
    () =>
      buildReviewQueue(snapshot.words, snapshot.reviewStates, {
        collectionId,
        includeAll: practiceAll,
      }),
    [snapshot.words, snapshot.reviewStates, collectionId, practiceAll],
  );

  const activeQueueIds = sessionQueueIds ?? computedQueue.map((w) => w.id);
  const currentWordId = activeQueueIds[0] ?? null;
  const currentWord = currentWordId ? wordMap.get(currentWordId) ?? null : null;
  const currentState = currentWordId ? stateMap.get(currentWordId) ?? null : null;

  const intervals = useMemo(() => {
    if (!currentWord) return null;
    return previewIntervals(currentState, currentWord.id);
  }, [currentWord, currentState]);

  const resetSession = useCallback((nextCollection: string, nextPracticeAll: boolean) => {
    setCollectionId(nextCollection);
    setPracticeAll(nextPracticeAll);
    setSessionQueueIds(null);
    setRevealed(false);
    setShowContext(false);
    setSessionReviewed(0);
  }, []);

  const handleRate = useCallback(
    async (rating: ReviewRating) => {
      if (!currentWord || ratingBusy) return;
      setRatingBusy(true);
      try {
        await submitReview(currentWord.id, rating);
        const rest = activeQueueIds.slice(1);
        // Re-insert "again" cards near the end of the current session for immediate reinforcement
        const nextQueue =
          rating === "again"
            ? [...rest.slice(0, 2), currentWord.id, ...rest.slice(2)]
            : rest;
        setSessionQueueIds(nextQueue);
        setSessionReviewed((c) => c + 1);
        setRevealed(false);
        setShowContext(false);
      } finally {
        setRatingBusy(false);
      }
    },
    [currentWord, ratingBusy, submitReview, activeQueueIds],
  );

  const speakCurrent = useCallback(() => {
    if (!currentWord || typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(currentWord.term);
      utter.lang = "en-US";
      utter.rate = 0.92;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore
    }
  }, [currentWord]);

  // Keyboard shortcuts: Space/Enter to flip, 1-4 to rate, A to pronounce
  useEffect(() => {
    if (!currentWord) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;

      if (e.key === " " || e.key === "Enter") {
        if (!revealed) {
          e.preventDefault();
          setRevealed(true);
        }
        return;
      }
      if (e.key.toLowerCase() === "a") {
        e.preventDefault();
        speakCurrent();
        return;
      }
      if (revealed) {
        const idx = ["1", "2", "3", "4"].indexOf(e.key);
        const rating = idx >= 0 ? RATING_ORDER[idx] : undefined;
        if (rating) {
          e.preventDefault();
          void handleRate(rating);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentWord, revealed, handleRate, speakCurrent]);

  const goalPct = Math.min(
    100,
    summary.dailyTarget > 0
      ? Math.round((summary.reviewedToday / summary.dailyTarget) * 100)
      : 0,
  );

  const ratingStyles: Record<ReviewRating, string> = {
    again:
      "border-[var(--danger)]/25 bg-[var(--danger-soft)] text-[var(--danger)] hover:border-[var(--danger)]/60",
    hard:
      "border-[var(--warning)]/25 bg-[var(--warning-soft)] text-[var(--warning)] hover:border-[var(--warning)]/60",
    good:
      "border-[var(--accent)]/25 bg-[var(--accent-soft)] text-[var(--accent)] hover:border-[var(--accent)]/60",
    easy:
      "border-[var(--success)]/25 bg-[var(--success-soft)] text-[var(--success)] hover:border-[var(--success)]/60",
  };

  const primarySource = currentWord?.sources[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6 max-w-3xl mx-auto"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--fg)]">
            {t("title")}
          </h1>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">{t("subtitle")}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Badge className="py-1 px-2.5 text-xs">
            <Flame className="h-3.5 w-3.5 text-[var(--warning)]" />
            {t("streak", { count: summary.streakDays })}
          </Badge>
          <Badge className="py-1 px-2.5 text-xs">
            <Target className="h-3.5 w-3.5 text-[var(--accent)]" />
            {t("goalProgress", {
              done: summary.reviewedToday,
              target: summary.dailyTarget,
            })}
          </Badge>
        </div>
      </div>

      {/* Compact daily stats strip */}
      <Card className="p-4 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-[var(--fg)]">
            {summary.goalMet ? t("goalMet") : t("dailyGoal")}
          </span>
          <span className="text-[var(--fg-muted)] tabular-nums">
            {goalPct}% · {t("dueToday", { count: summary.dueCount })}
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
          <motion.div
            className="h-full rounded-full"
            initial={false}
            animate={{ width: `${goalPct}%` }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            style={{
              backgroundColor: summary.goalMet ? "var(--success)" : "var(--accent)",
            }}
          />
        </div>
        <div className="grid grid-cols-3 gap-2 pt-1 text-center">
          <div>
            <p className="text-base font-bold text-[var(--fg)] tabular-nums">
              {summary.dueCount}
            </p>
            <p className="text-[11px] text-[var(--fg-muted)]">{t("dueCountLabel")}</p>
          </div>
          <div>
            <p className="text-base font-bold text-[var(--fg)] tabular-nums">
              {summary.totalReviews > 0 ? `${summary.retentionRate}%` : "—"}
            </p>
            <p className="text-[11px] text-[var(--fg-muted)]">{t("retention")}</p>
          </div>
          <div>
            <p className="text-base font-bold text-[var(--fg)] tabular-nums">
              {summary.masteredCount}
            </p>
            <p className="text-[11px] text-[var(--fg-muted)]">{t("mastered")}</p>
          </div>
        </div>
      </Card>

      {/* Collection filter chips */}
      {snapshot.collections.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => resetSession("all", practiceAll)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
              collectionId === "all"
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)] hover:bg-[var(--surface-muted)]",
            )}
          >
            <Layers className="h-3 w-3" />
            {t("allDue")}
          </button>
          {snapshot.collections.map((col) => (
            <button
              key={col.id}
              type="button"
              onClick={() => resetSession(col.id, practiceAll)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                collectionId === col.id
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)] hover:bg-[var(--surface-muted)]",
              )}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: col.color ?? "#4F46E5" }}
              />
              {col.title}
            </button>
          ))}
        </div>
      ) : null}

      {/* Main Flashcard Stage */}
      {snapshot.words.length === 0 ? (
        <EmptyState
          icon={<GraduationCap className="h-5 w-5" />}
          title={t("noWordsTitle")}
          description={t("noWordsDesc")}
          action={
            <Button onClick={() => openQuickAdd()}>
              <Plus className="h-4 w-4" />
              {tCommon("create")}
            </Button>
          }
        />
      ) : !currentWord ? (
        <Card className="p-8 sm:p-10 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--success-soft)] text-[var(--success)]">
            {sessionReviewed > 0 ? (
              <Sparkles className="h-6 w-6" />
            ) : (
              <CheckCircle2 className="h-6 w-6" />
            )}
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--fg)]">
              {sessionReviewed > 0 ? t("sessionCompleteTitle") : t("allCaughtUpTitle")}
            </h2>
            <p className="mt-1 text-sm text-[var(--fg-muted)] max-w-md mx-auto">
              {sessionReviewed > 0
                ? t("sessionCompleteDesc", { count: sessionReviewed })
                : t("allCaughtUpDesc")}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <Button onClick={() => resetSession(collectionId, true)}>
              <RotateCcw className="h-4 w-4" />
              {t("reviewAgain")}
            </Button>
            <Link href="/dashboard">
              <Button variant="secondary">{t("backToDashboard")}</Button>
            </Link>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-[var(--fg-muted)] px-1">
            <span>{t("remaining", { count: activeQueueIds.length })}</span>
            {practiceAll ? (
              <button
                type="button"
                onClick={() => resetSession(collectionId, false)}
                className="font-medium text-[var(--accent)] hover:underline cursor-pointer"
              >
                {t("allDue")}
              </button>
            ) : null}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentWord.id}
              initial={{ opacity: 0, y: 12, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.99 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
            >
              <Card className="p-6 sm:p-8 min-h-[290px] flex flex-col justify-between gap-6">
                {/* Front */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge status={currentWord.learningStatus} />
                    <div className="flex items-center gap-2">
                      {primarySource?.originalSentence && !revealed ? (
                        <button
                          type="button"
                          onClick={() => setShowContext((v) => !v)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1 text-[11px] font-medium text-[var(--fg-secondary)] hover:bg-[var(--surface-muted)] cursor-pointer"
                        >
                          <Quote className="h-3 w-3" />
                          {showContext ? t("hideContext") : t("showContext")}
                        </button>
                      ) : null}
                      <PronounceButton
                        term={currentWord.term}
                        label={t("pronounce")}
                        size="md"
                      />
                    </div>
                  </div>

                  <div className="py-5 text-center space-y-2">
                    <h2 className="ltr-text text-3xl sm:text-4xl font-bold tracking-tight text-[var(--fg)]">
                      {currentWord.term}
                    </h2>
                    {currentWord.pronunciation ? (
                      <p className="ltr-text text-sm text-[var(--fg-muted)]">
                        {currentWord.pronunciation}
                      </p>
                    ) : null}
                  </div>

                  {!revealed && showContext && primarySource?.originalSentence ? (
                    <div className="flex items-start gap-2 rounded-xl bg-[var(--surface-muted)]/70 p-3.5 text-start">
                      <Quote className="mt-0.5 h-4 w-4 shrink-0 text-[var(--fg-muted)]" />
                      <p className="ltr-text text-sm italic text-[var(--fg-secondary)] leading-relaxed">
                        {primarySource.originalSentence}
                      </p>
                    </div>
                  ) : null}
                </div>

                {/* Revealed Back */}
                <AnimatePresence initial={false}>
                  {revealed ? (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden border-t border-[var(--border-subtle)] pt-5 space-y-4"
                    >
                      {currentWord.translation ? (
                        <p className="rtl-text text-center text-xl font-bold text-[var(--accent)]">
                          {currentWord.translation}
                        </p>
                      ) : null}

                      {currentWord.definition ? (
                        <p className="ltr-text text-center text-sm text-[var(--fg)] leading-relaxed max-w-xl mx-auto">
                          {currentWord.definition}
                        </p>
                      ) : null}

                      {currentWord.exampleSentence ? (
                        <p className="ltr-text text-center text-xs italic text-[var(--fg-secondary)] max-w-xl mx-auto">
                          “{currentWord.exampleSentence}”
                        </p>
                      ) : null}

                      {primarySource?.originalSentence ? (
                        <div className="rounded-xl bg-[var(--bg)] border border-[var(--border-subtle)] p-3.5 space-y-1.5">
                          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--fg-muted)]">
                            <SourceIcon
                              type={primarySource.source?.type ?? "other"}
                              className="h-3.5 w-3.5 text-[var(--accent)]"
                            />
                            <span>{primarySource.source?.title ?? "Source"}</span>
                            {primarySource.pageNumber ? (
                              <span>
                                · {tCommon("page")} {primarySource.pageNumber}
                              </span>
                            ) : null}
                          </div>
                          <p className="ltr-text text-xs italic text-[var(--fg-secondary)] leading-relaxed">
                            {primarySource.originalSentence}
                          </p>
                        </div>
                      ) : null}

                      {currentWord.personalNotes ? (
                        <p className="text-xs text-[var(--fg-muted)] bg-[var(--surface-muted)]/60 rounded-lg px-3 py-2">
                          {currentWord.personalNotes}
                        </p>
                      ) : null}
                    </motion.div>
                  ) : (
                    <div className="text-center text-xs text-[var(--fg-muted)] pt-2">
                      {t("tapToReveal")}
                    </div>
                  )}
                </AnimatePresence>
              </Card>
            </motion.div>
          </AnimatePresence>

          {/* Action / Rating bar */}
          {!revealed ? (
            <Button
              size="lg"
              className="w-full h-12 text-sm font-semibold"
              onClick={() => setRevealed(true)}
            >
              <Eye className="h-4 w-4" />
              {t("showAnswer")}
            </Button>
          ) : (
            <div className="space-y-2.5">
              <p className="text-center text-xs font-medium text-[var(--fg-muted)]">
                {t("howWell")}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {RATING_ORDER.map((rating, idx) => (
                  <button
                    key={rating}
                    type="button"
                    disabled={ratingBusy}
                    onClick={() => void handleRate(rating)}
                    className={cn(
                      "flex flex-col items-center justify-center gap-1 rounded-xl border py-3 px-3 transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer",
                      ratingStyles[rating],
                    )}
                  >
                    <span className="text-sm font-semibold">
                      {t(`ratings.${rating}`)}
                    </span>
                    <span className="text-[11px] opacity-80 tabular-nums">
                      {intervals
                        ? formatIntervalShort(intervals[rating].intervalDays, locale)
                        : ""}{" "}
                      · {idx + 1}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className="hidden sm:block text-center text-[11px] text-[var(--fg-muted)]">
            {t("shortcutsHint")}
          </p>
        </div>
      )}
    </motion.div>
  );
}
