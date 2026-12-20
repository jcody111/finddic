"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { ArrowLeft, BookMarked, Edit3, Plus, Search, Trash2 } from "lucide-react";
import { LexoraService } from "@lexora/core";
import type { LearningStatus, WordSortOption } from "@lexora/types";
import { useLexoraStore } from "@/store/use-lexora-store";
import { Badge, Button, EmptyState, Input, Select } from "@/components/ui/primitives";
import { SourceIcon } from "@/components/ui/source-icon";
import { WordCard } from "@/components/vocabulary/word-card";
import { CollectionModal } from "@/components/collections/collection-modal";

export default function CollectionDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const t = useTranslations("collections");
  const tCommon = useTranslations("common");
  const tSource = useTranslations("sourceTypes");
  const tStatus = useTranslations("status");
  const tSort = useTranslations("sort");

  const snapshot = useLexoraStore((s) => s.snapshot);
  const openQuickAdd = useLexoraStore((s) => s.openQuickAdd);
  const deleteCollection = useLexoraStore((s) => s.deleteCollection);
  const pushToast = useLexoraStore((s) => s.pushToast);

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<LearningStatus | "all">("all");
  const [sort, setSort] = useState<WordSortOption>("newest");
  const [editOpen, setEditOpen] = useState(false);

  const collection = snapshot.collections.find((c) => c.id === params.id) ?? null;
  const collectionMap = useMemo(
    () => new Map(snapshot.collections.map((c) => [c.id, c])),
    [snapshot.collections],
  );

  const words = useMemo(() => {
    if (!collection) return [];
    return LexoraService.filterWords(snapshot.words, {
      collectionId: collection.id,
      query,
      status,
      sort,
    });
  }, [snapshot.words, collection, query, status, sort]);

  if (!collection) {
    return (
      <EmptyState
        icon={<BookMarked className="h-5 w-5" />}
        title={tCommon("noResults")}
        action={
          <Link href="/collections">
            <Button variant="secondary">{tCommon("back")}</Button>
          </Link>
        }
      />
    );
  }

  const handleDelete = async () => {
    if (!window.confirm(t("deleteConfirm"))) return;
    await deleteCollection(collection.id);
    pushToast(tCommon("deletedSuccessfully"), "success");
    router.push("/collections");
  };

  const accent = collection.color ?? "#4F46E5";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-5"
    >
      <Link
        href="/collections"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
      >
        <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
        {t("title")}
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex items-start gap-3.5 min-w-0">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: `${accent}1A`, color: accent }}
          >
            <SourceIcon type={collection.sourceType} className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-[var(--fg)]">{collection.title}</h1>
              <Badge>{tSource(collection.sourceType)}</Badge>
            </div>
            {collection.description ? (
              <p className="mt-1 text-sm text-[var(--fg-secondary)]">
                {collection.description}
              </p>
            ) : null}
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-medium text-[var(--fg-muted)]">
                {collection.wordCount === 1
                  ? tCommon("wordCountOne")
                  : tCommon("wordsCount", { count: collection.wordCount })}
              </span>
              {collection.tags.map((tag) => (
                <Badge key={tag}>#{tag}</Badge>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <Button
            onClick={() => openQuickAdd({ collectionIds: [collection.id] })}
          >
            <Plus className="h-4 w-4" />
            {t("addWordHere")}
          </Button>
          <Button variant="secondary" size="icon" onClick={() => setEditOpen(true)} aria-label={tCommon("edit")}>
            <Edit3 className="h-4 w-4" />
          </Button>
          <Button variant="danger" size="icon" onClick={handleDelete} aria-label={tCommon("delete")}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Filters */}
      {collection.wordCount > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--fg-muted)]" />
            <Input
              className="ps-9"
              placeholder={tCommon("search")}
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
            value={sort}
            onChange={(e) => setSort(e.target.value as WordSortOption)}
          >
            <option value="newest">{tSort("newest")}</option>
            <option value="alphabetical">{tSort("alphabetical")}</option>
            <option value="updated">{tSort("updated")}</option>
          </Select>
        </div>
      ) : null}

      {words.length === 0 ? (
        <EmptyState
          icon={<BookMarked className="h-5 w-5" />}
          title={t("noWordsTitle")}
          description={t("noWordsDesc")}
          action={
            <Button onClick={() => openQuickAdd({ collectionIds: [collection.id] })}>
              <Plus className="h-4 w-4" />
              {t("addWordHere")}
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {words.map((word) => (
            <WordCard key={word.id} word={word} collectionMap={collectionMap} />
          ))}
        </div>
      )}

      <CollectionModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        initial={collection}
      />
    </motion.div>
  );
}
