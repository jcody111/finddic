"use client";

import React, { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { FolderOpen, Plus, Search } from "lucide-react";
import { LexoraService } from "@lexora/core";
import type { CollectionSortOption, SourceType } from "@lexora/types";
import { useLexoraStore } from "@/store/use-lexora-store";
import { Button, EmptyState, Input, Select } from "@/components/ui/primitives";
import { SOURCE_TYPES } from "@/components/ui/source-icon";
import { CollectionCard } from "@/components/collections/collection-card";
import { CollectionModal } from "@/components/collections/collection-modal";

export default function CollectionsPage() {
  const t = useTranslations("collections");
  const tCommon = useTranslations("common");
  const tSource = useTranslations("sourceTypes");
  const tSort = useTranslations("sort");

  const collections = useLexoraStore((s) => s.snapshot.collections);

  const [query, setQuery] = useState("");
  const [sourceType, setSourceType] = useState<SourceType | "all">("all");
  const [sort, setSort] = useState<CollectionSortOption>("updated");
  const [modalOpen, setModalOpen] = useState(false);

  const filtered = useMemo(
    () =>
      LexoraService.filterCollections(collections, {
        query,
        sourceType,
        sort,
      }),
    [collections, query, sourceType, sort],
  );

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
        <Button onClick={() => setModalOpen(true)} className="self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          {t("newCollection")}
        </Button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--fg-muted)]" />
          <Input
            className="ps-9"
            placeholder={t("searchPlaceholder")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <Select
          value={sourceType}
          onChange={(e) => setSourceType(e.target.value as SourceType | "all")}
        >
          <option value="all">{tCommon("all")}</option>
          {SOURCE_TYPES.map((st) => (
            <option key={st} value={st}>
              {tSource(st)}
            </option>
          ))}
        </Select>
        <Select
          value={sort}
          onChange={(e) => setSort(e.target.value as CollectionSortOption)}
        >
          <option value="updated">{tSort("updated")}</option>
          <option value="newest">{tSort("newest")}</option>
          <option value="alphabetical">{tSort("alphabetical")}</option>
          <option value="word-count">{tSort("wordCount")}</option>
        </Select>
      </div>

      {collections.length === 0 ? (
        <EmptyState
          icon={<FolderOpen className="h-5 w-5" />}
          title={t("emptyTitle")}
          description={t("emptyDesc")}
          action={
            <Button onClick={() => setModalOpen(true)}>
              <Plus className="h-4 w-4" />
              {t("newCollection")}
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Search className="h-5 w-5" />}
          title={tCommon("noResults")}
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setQuery("");
                setSourceType("all");
              }}
            >
              {tCommon("clearFilters")}
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filtered.map((col) => (
            <CollectionCard key={col.id} collection={col} />
          ))}
        </div>
      )}

      <CollectionModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </motion.div>
  );
}
