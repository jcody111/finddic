"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Edit3,
  ExternalLink,
  Layers,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import type { SourceType, SourceWithStats } from "@lexora/types";
import { useLexoraStore } from "@/store/use-lexora-store";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Label,
  Modal,
  Select,
  Textarea,
} from "@/components/ui/primitives";
import { SOURCE_TYPES, SourceIcon } from "@/components/ui/source-icon";

export default function SourcesPage() {
  const t = useTranslations("sources");
  const tCommon = useTranslations("common");
  const tSource = useTranslations("sourceTypes");

  const sources = useLexoraStore((s) => s.snapshot.sources);
  const createSource = useLexoraStore((s) => s.createSource);
  const updateSource = useLexoraStore((s) => s.updateSource);
  const deleteSource = useLexoraStore((s) => s.deleteSource);
  const openQuickAdd = useLexoraStore((s) => s.openQuickAdd);
  const pushToast = useLexoraStore((s) => s.pushToast);

  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<SourceType | "all">("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SourceWithStats | null>(null);

  const [title, setTitle] = useState("");
  const [type, setType] = useState<SourceType>("book");
  const [author, setAuthor] = useState("");
  const [url, setUrl] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sources.filter((src) => {
      if (typeFilter !== "all" && src.type !== typeFilter) return false;
      if (!q) return true;
      return [src.title, src.author ?? "", src.description ?? "", src.url ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [sources, query, typeFilter]);

  const openCreate = () => {
    setEditing(null);
    setTitle("");
    setType("book");
    setAuthor("");
    setUrl("");
    setDescription("");
    setModalOpen(true);
  };

  const openEdit = (src: SourceWithStats) => {
    setEditing(src);
    setTitle(src.title);
    setType(src.type);
    setAuthor(src.author ?? "");
    setUrl(src.url ?? "");
    setDescription(src.description ?? "");
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        type,
        author: author.trim() || undefined,
        url: url.trim() || undefined,
        description: description.trim() || undefined,
      };
      if (editing) {
        await updateSource(editing.id, payload);
      } else {
        await createSource(payload);
      }
      pushToast(tCommon("savedSuccessfully"), "success");
      setModalOpen(false);
    } catch (err) {
      pushToast(err instanceof Error ? err.message : tCommon("somethingWentWrong"), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (src: SourceWithStats) => {
    if (!window.confirm(t("deleteConfirm"))) return;
    await deleteSource(src.id);
    pushToast(tCommon("deletedSuccessfully"), "success");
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
        <Button onClick={openCreate} className="self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          {t("newSource")}
        </Button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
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
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as SourceType | "all")}
        >
          <option value="all">{tCommon("all")}</option>
          {SOURCE_TYPES.map((st) => (
            <option key={st} value={st}>
              {tSource(st)}
            </option>
          ))}
        </Select>
      </div>

      {sources.length === 0 ? (
        <EmptyState
          icon={<Layers className="h-5 w-5" />}
          title={t("emptyTitle")}
          description={t("emptyDesc")}
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              {t("newSource")}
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
                setTypeFilter("all");
              }}
            >
              {tCommon("clearFilters")}
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filtered.map((src) => (
            <Card key={src.id} className="p-4 flex flex-col justify-between gap-3">
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                      <SourceIcon type={src.type} className="h-[18px] w-[18px]" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-[var(--fg)] truncate">
                        {src.title}
                      </h3>
                      <p className="text-[11px] text-[var(--fg-muted)]">
                        {tSource(src.type)}
                        {src.author ? ` · ${src.author}` : ""}
                      </p>
                    </div>
                  </div>
                  <Badge className="shrink-0">
                    {src.wordCount === 1
                      ? tCommon("wordCountOne")
                      : tCommon("wordsCount", { count: src.wordCount })}
                  </Badge>
                </div>

                {src.description ? (
                  <p className="text-xs text-[var(--fg-secondary)] line-clamp-2">
                    {src.description}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border-subtle)]">
                <div className="flex items-center gap-1.5">
                  <Link
                    href={`/vocabulary?source=${src.id}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
                  >
                    {t("viewWords")}
                    <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                  </Link>
                  {src.url ? (
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ms-2 inline-flex items-center gap-1 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)]"
                      title={t("openLink")}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : null}
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      openQuickAdd({
                        sourceId: src.id,
                        sourceLabel: src.title,
                      })
                    }
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {t("addWordHere")}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => openEdit(src)}
                    aria-label={tCommon("edit")}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                    onClick={() => void handleDelete(src)}
                    aria-label={tCommon("delete")}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? t("editSource") : t("newSource")}
      >
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <Label htmlFor="src-title">{t("titleLabel")} *</Label>
            <Input
              id="src-title"
              autoFocus
              required
              placeholder={t("titlePlaceholder")}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="src-type">{t("typeLabel")}</Label>
              <Select
                id="src-type"
                value={type}
                onChange={(e) => setType(e.target.value as SourceType)}
              >
                {SOURCE_TYPES.map((st) => (
                  <option key={st} value={st}>
                    {tSource(st)}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="src-author">{t("authorLabel")}</Label>
              <Input
                id="src-author"
                placeholder={t("authorPlaceholder")}
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
              />
            </div>
          </div>
          <div>
            <Label htmlFor="src-url">{t("urlLabel")}</Label>
            <Input
              id="src-url"
              type="url"
              className="ltr-text"
              placeholder={t("urlPlaceholder")}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="src-desc">{t("descriptionLabel")}</Label>
            <Textarea
              id="src-desc"
              className="min-h-[72px]"
              placeholder={t("descriptionPlaceholder")}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              {tCommon("cancel")}
            </Button>
            <Button type="submit" disabled={saving}>
              {editing ? tCommon("save") : tCommon("create")}
            </Button>
          </div>
        </form>
      </Modal>
    </motion.div>
  );
}
