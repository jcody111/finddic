"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BookMarked,
  CheckCircle2,
  FilePenLine,
  FileText,
  Flame,
  FolderOpen,
  GraduationCap,
  Plus,
  TrendingUp,
} from "lucide-react";
import { LexoraService, computeReviewSummary } from "@lexora/core";
import { useLexoraStore } from "@/store/use-lexora-store";
import { Button, Card, EmptyState } from "@/components/ui/primitives";
import { CollectionCard } from "@/components/collections/collection-card";
import { WordCard } from "@/components/vocabulary/word-card";

function getGreetingKey(): "greetingMorning" | "greetingAfternoon" | "greetingEvening" {
  const hour = new Date().getHours();
  if (hour < 12) return "greetingMorning";
  if (hour < 18) return "greetingAfternoon";
  return "greetingEvening";
}

export default function DashboardPage() {
  const t = useTranslations("dashboard");
  const tCommon = useTranslations("common");
  const tNav = useTranslations("nav");
  const tReview = useTranslations("review");

  const snapshot = useLexoraStore((s) => s.snapshot);
  const locale = useLexoraStore((s) => s.locale);
  const openQuickAdd = useLexoraStore((s) => s.openQuickAdd);

  const summary = useMemo(
    () => LexoraService.computeDashboard(snapshot, locale),
    [snapshot, locale],
  );

  const reviewSummary = useMemo(
    () =>
      computeReviewSummary(
        snapshot.words,
        snapshot.reviewStates,
        snapshot.reviewLogs,
        snapshot.learningGoals,
      ),
    [snapshot.words, snapshot.reviewStates, snapshot.reviewLogs, snapshot.learningGoals],
  );

  const goalPct = Math.min(
    100,
    reviewSummary.dailyTarget > 0
      ? Math.round((reviewSummary.reviewedToday / reviewSummary.dailyTarget) * 100)
      : 0,
  );

  const collectionMap = useMemo(
    () => new Map(snapshot.collections.map((c) => [c.id, c])),
    [snapshot.collections],
  );

  const maxActivity = Math.max(1, ...summary.dailyActivity.map((d) => d.count));
  const greetingName = snapshot.profile?.displayName;

  const stats = [
    {
      label: t("totalWords"),
      value: summary.totalWords,
      icon: BookMarked,
      accent: "var(--accent)",
      soft: "var(--accent-soft)",
    },
    {
      label: t("totalCollections"),
      value: summary.totalCollections,
      icon: FolderOpen,
      accent: "#0D9488",
      soft: "rgba(13,148,136,0.12)",
    },
    {
      label: t("thisWeek"),
      value: summary.wordsAddedThisWeek,
      icon: TrendingUp,
      accent: "var(--warning)",
      soft: "var(--warning-soft)",
    },
    {
      label: t("knownWords"),
      value: summary.statusBreakdown.known,
      icon: CheckCircle2,
      accent: "var(--success)",
      soft: "var(--success-soft)",
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--fg)]">
            {t(getGreetingKey())}
            {greetingName ? `, ${greetingName}` : ""}
          </h1>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">{t("subtitle")}</p>
        </div>

        <Button onClick={() => openQuickAdd()} className="self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          {tNav("quickAdd")}
        </Button>
      </div>

      {/* Stat strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="p-4 flex items-center gap-3.5">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{ backgroundColor: stat.soft, color: stat.accent }}
              >
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-2xl font-bold leading-none text-[var(--fg)] tabular-nums">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs text-[var(--fg-muted)] truncate">
                  {stat.label}
                </p>
              </div>
            </Card>
          );
        })}
      </div>

      {summary.totalWords === 0 && summary.totalCollections === 0 ? (
        <EmptyState
          icon={<BookMarked className="h-5 w-5" />}
          title={t("emptyTitle")}
          description={t("emptyDesc")}
          action={
            <Button onClick={() => openQuickAdd()}>
              <Plus className="h-4 w-4" />
              {t("quickAddCta")}
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left main column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Recently updated collections */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[var(--fg)]">
                  {t("recentCollections")}
                </h2>
                <Link
                  href="/collections"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
                >
                  {tCommon("viewAll")}
                  <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                </Link>
              </div>

              {summary.recentCollections.length === 0 ? (
                <Card className="p-6 text-center text-xs text-[var(--fg-muted)]">
                  {tCommon("noResults")}
                </Card>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {summary.recentCollections.map((col) => (
                    <CollectionCard key={col.id} collection={col} />
                  ))}
                </div>
              )}
            </section>

            {/* Recently added words */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[var(--fg)]">
                  {t("recentWords")}
                </h2>
                <Link
                  href="/vocabulary"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
                >
                  {tCommon("viewAll")}
                  <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {summary.recentWords.map((word) => (
                  <WordCard
                    key={word.id}
                    word={word}
                    collectionMap={collectionMap}
                  />
                ))}
              </div>
            </section>
          </div>

          {/* Right compact sidebar column */}
          <div className="space-y-4">
            {/* Compact Daily Review & Goal card */}
            <Card className="p-4 space-y-3 border-[var(--accent)]/25 bg-[var(--accent-soft)]/35">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-white">
                    <GraduationCap className="h-[18px] w-[18px]" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-[var(--fg)]">
                      {tReview("title")}
                    </h2>
                    <p className="text-[11px] text-[var(--fg-muted)]">
                      {tReview("dueToday", { count: reviewSummary.dueCount })}
                    </p>
                  </div>
                </div>
                {reviewSummary.streakDays > 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface)] border border-[var(--border)] px-2 py-0.5 text-[11px] font-medium text-[var(--fg-secondary)]">
                    <Flame className="h-3 w-3 text-[var(--warning)]" />
                    {reviewSummary.streakDays}
                  </span>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[var(--fg-secondary)]">
                    {reviewSummary.goalMet ? tReview("goalMet") : tReview("dailyGoal")}
                  </span>
                  <span className="font-medium text-[var(--fg)] tabular-nums">
                    {reviewSummary.reviewedToday}/{reviewSummary.dailyTarget}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface)]">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${goalPct}%`,
                      backgroundColor: reviewSummary.goalMet
                        ? "var(--success)"
                        : "var(--accent)",
                    }}
                  />
                </div>
              </div>

              <Link href="/review" className="block">
                <Button className="w-full" size="sm">
                  {tReview("startReview")}
                </Button>
              </Link>
            </Card>

            {/* Compact 7-day activity */}
            <Card className="p-4">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-semibold text-[var(--fg)]">
                    {t("activityTitle")}
                  </h2>
                  <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">
                    {t("activitySubtitle", { count: summary.wordsAddedThisWeek })}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-2 items-end h-24 pt-2">
                {summary.dailyActivity.map((day) => {
                  const pct = day.count > 0 ? Math.max(18, Math.round((day.count / maxActivity) * 100)) : 8;
                  return (
                    <div
                      key={day.date}
                      className="flex flex-col items-center gap-1.5 h-full justify-end"
                      title={`${day.label}: ${day.count}`}
                    >
                      <div className="w-full flex items-end justify-center flex-1">
                        <div
                          className="w-full max-w-[24px] rounded-md transition-all duration-300"
                          style={{
                            height: `${pct}%`,
                            backgroundColor:
                              day.count > 0 ? "var(--accent)" : "var(--surface-muted)",
                          }}
                        />
                      </div>
                      <span className="text-[10px] text-[var(--fg-muted)] truncate max-w-full">
                        {day.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </Card>

            {/* Quick Reading & Writing tools */}
            <Card className="p-4 space-y-2.5">
              <h2 className="text-sm font-semibold text-[var(--fg)]">
                {t("quickTools")}
              </h2>

              <Link
                href="/reader"
                className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg)] p-3 hover:border-[var(--accent)]/40 transition-colors"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                  <FileText className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[var(--fg)]">
                    {t("openReader")}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--fg-muted)] leading-relaxed">
                    {t("openReaderDesc")}
                  </p>
                </div>
              </Link>

              <Link
                href="/editor"
                className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg)] p-3 hover:border-[var(--accent)]/40 transition-colors"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--success-soft)] text-[var(--success)]">
                  <FilePenLine className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[var(--fg)]">
                    {t("openEditor")}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--fg-muted)] leading-relaxed">
                    {t("openEditorDesc")}
                  </p>
                </div>
              </Link>
            </Card>
          </div>
        </div>
      )}
    </motion.div>
  );
}
