"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { BookMarked, Plus, Search } from "lucide-react";
import { LexoraService } from "@lexora/core";
import type { LearningStatus, WordSortOption } from "@lexora/types";
import { useLexoraStore } from "@/store/use-lexora-store";
import { Button, EmptyState, Input, Select } from "@/components/ui/primitives";
import { WordCard } from "@/components/vocabulary/word-card";

function VocabularyContent() {
  const searchParams = useSearchParams();
  const initialSource = searchParams.get("source") ?? "all";
  const initialCollection = searchParams.get("collection") ?? "all";

  const t = useTranslations("vocabulary");
  const tCommon = useTranslations("common");
  const tStatus = useTranslations("status");
  const tSort = useTranslations("sort");

  const snapshot = useLexoraStore((s) => s.snapshot);
  const openQuickAdd = useLexoraStore((s) => s.openQuickAdd);

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<LearningStatus | "all">("all");
  const [collectionId, setCollectionId] = useState<string>(initialCollection);
  const [sourceId, setSourceId] = useState<string>(initialSource);
  const [sort, setSort] = useState<WordSortOption>("newest");

  const collectionMap = useMemo(
    () => new Map(snapshot.collections.map((c) => [c.id, c])),
    [snapshot.collections],
  );

  const filtered = useMemo(
    () =>
      LexoraService.filterWords(snapshot.words, {
        query,
        status,
        collectionId,
        sourceId,
        sort,
      }),
    [snapshot.words, query, status, collectionId, sourceId, sort],
  );

  const clearFilters = () => {
    setQuery("");
    setStatus("all");
    setCollectionId("all");
    setSourceId("all");
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--fg)]">
            {t("title")}
          </h1>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">{t("subtitle")}</p>
        </div>
        <Button onClick={() => openQuickAdd()} className="self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          {t("addWord")}
        </Button>
      </div>

      {/* Filters bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--fg-muted)]" />
          <Input
            className="ps-9"
            placeholder={t("searchPlaceholder")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <Select
          value={status}
          onChange={(e) => setStatus(e.target.value as LearningStatus | "all")}
        >
          <option value="all">{tCommon("all")}</option>
          <option value="new">{tStatus("new")}</option>
          <option value="learning">{tStatus("learning")}</option>
          <option value="known">{tStatus("known")}</option>
        </Select>

        <Select
          value={collectionId}
          onChange={(e) => setCollectionId(e.target.value)}
        >
          <option value="all">{tCommon("all")}</option>
          {snapshot.collections.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </Select>

        <Select
          value={sort}
          onChange={(e) => setSort(e.target.value as WordSortOption)}
        >
          <option value="newest">{tSort("newest")}</option>
          <option value="oldest">{tSort("oldest")}</option>
          <option value="alphabetical">{tSort("alphabetical")}</option>
          <option value="alphabetical-desc">{tSort("alphabeticalDesc")}</option>
          <option value="updated">{tSort("updated")}</option>
        </Select>
      </div>

      {sourceId !== "all" ? (
        <div className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface-muted)]/60 px-3 py-2 text-xs">
          <span>
            {snapshot.sources.find((s) => s.id === sourceId)?.title ?? sourceId}
          </span>
          <button
            type="button"
            onClick={() => setSourceId("all")}
            className="font-medium text-[var(--accent)] hover:underline cursor-pointer"
          >
            {tCommon("clearFilters")}
          </button>
        </div>
      ) : null}

      {snapshot.words.length === 0 ? (
        <EmptyState
          icon={<BookMarked className="h-5 w-5" />}
          title={t("emptyTitle")}
          description={t("emptyDesc")}
          action={
            <Button onClick={() => openQuickAdd()}>
              <Plus className="h-4 w-4" />
              {t("addWord")}
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Search className="h-5 w-5" />}
          title={t("noMatchTitle")}
          description={t("noMatchDesc")}
          action={
            <Button variant="secondary" onClick={clearFilters}>
              {tCommon("clearFilters")}
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((word) => (
            <WordCard key={word.id} word={word} collectionMap={collectionMap} />
          ))}
        </div>
      )}
    </motion.div>
  );
}

export default function VocabularyPage() {
  return (
    <Suspense>
      <VocabularyContent />
    </Suspense>
  );
}
