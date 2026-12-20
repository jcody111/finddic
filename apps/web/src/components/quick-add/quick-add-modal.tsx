"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { AlertCircle, ChevronDown, ChevronUp, Plus, Sparkles } from "lucide-react";
import { normalizeTerm, parseTagsInput } from "@lexora/utils";
import type { LearningStatus, SourceType } from "@lexora/types";
import { useLexoraStore } from "@/store/use-lexora-store";
import { Button, Input, Label, Modal, Select, Textarea } from "@/components/ui/primitives";
import { SOURCE_TYPES } from "@/components/ui/source-icon";
import { StatusBadge } from "@/components/ui/status-badge";
import { cn } from "@/lib/utils";

export function QuickAddModal() {
  const t = useTranslations("quickAdd");
  const tCommon = useTranslations("common");
  const tStatus = useTranslations("status");
  const tSource = useTranslations("sourceTypes");

  const open = useLexoraStore((s) => s.quickAddOpen);
  const prefill = useLexoraStore((s) => s.quickAddPrefill);
  const close = useLexoraStore((s) => s.closeQuickAdd);
  const snapshot = useLexoraStore((s) => s.snapshot);
  const quickAddWord = useLexoraStore((s) => s.quickAddWord);
  const pushToast = useLexoraStore((s) => s.pushToast);

  const [term, setTerm] = useState("");
  const [translation, setTranslation] = useState("");
  const [definition, setDefinition] = useState("");
  const [pronunciation, setPronunciation] = useState("");
  const [exampleSentence, setExampleSentence] = useState("");
  const [originalSentence, setOriginalSentence] = useState("");
  const [pageNumber, setPageNumber] = useState("");
  const [personalNotes, setPersonalNotes] = useState("");
  const [learningStatus, setLearningStatus] = useState<LearningStatus>("new");
  const [tagsInput, setTagsInput] = useState("");
  const [selectedCollections, setSelectedCollections] = useState<string[]>([]);
  const [sourceId, setSourceId] = useState<string>("");
  const [creatingSource, setCreatingSource] = useState(false);
  const [newSourceTitle, setNewSourceTitle] = useState("");
  const [newSourceType, setNewSourceType] = useState<SourceType>("book");
  const [newSourceAuthor, setNewSourceAuthor] = useState("");
  const [showMore, setShowMore] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTerm(prefill?.term ?? "");
    setTranslation("");
    setDefinition("");
    setPronunciation("");
    setExampleSentence("");
    setOriginalSentence(prefill?.originalSentence ?? "");
    setPageNumber(prefill?.pageNumber ? String(prefill.pageNumber) : "");
    setPersonalNotes("");
    setLearningStatus("new");
    setTagsInput("");
    setSelectedCollections(prefill?.collectionIds ?? []);
    setSourceId(prefill?.sourceId ?? "");
    setCreatingSource(false);
    setNewSourceTitle("");
    setNewSourceType("book");
    setNewSourceAuthor("");
    setShowMore(Boolean(prefill?.originalSentence || prefill?.sourceId || prefill?.pageNumber));
    setFormError(null);
  }, [open, prefill]);

  const duplicateWord = useMemo(() => {
    const normalized = normalizeTerm(term);
    if (!normalized) return null;
    return snapshot.words.find((w) => w.normalizedTerm === normalized) ?? null;
  }, [term, snapshot.words]);

  const toggleCollection = (id: string) => {
    setSelectedCollections((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!term.trim()) {
      setFormError(t("termLabel") + " is required");
      return;
    }
    setSubmitting(true);
    setFormError(null);

    try {
      const parsedPage = pageNumber.trim() ? Number.parseInt(pageNumber.trim(), 10) : undefined;
      const result = await quickAddWord({
        term: term.trim(),
        translation: translation.trim() || undefined,
        definition: definition.trim() || undefined,
        pronunciation: pronunciation.trim() || undefined,
        exampleSentence: exampleSentence.trim() || undefined,
        personalNotes: personalNotes.trim() || undefined,
        learningStatus,
        tags: parseTagsInput(tagsInput),
        collectionIds: selectedCollections,
        sourceId: !creatingSource && sourceId ? sourceId : undefined,
        newSource:
          creatingSource && newSourceTitle.trim()
            ? {
                title: newSourceTitle.trim(),
                type: newSourceType,
                author: newSourceAuthor.trim() || undefined,
              }
            : undefined,
        originalSentence: originalSentence.trim() || undefined,
        pageNumber: parsedPage && parsedPage > 0 ? parsedPage : undefined,
      });

      pushToast(
        result.isDuplicate
          ? t("linkedToast", { term: result.word.term })
          : t("savedToast", { term: result.word.term }),
        "success",
      );
      close();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : tCommon("somethingWentWrong"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={t("title")}
      subtitle={t("subtitle")}
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {prefill?.sourceLabel ? (
          <div className="flex items-center gap-2 rounded-lg bg-[var(--accent-soft)] px-3 py-2 text-xs font-medium text-[var(--accent)]">
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span>{t("fromReaderBanner", { source: prefill.sourceLabel })}</span>
          </div>
        ) : null}

        <div>
          <Label htmlFor="quick-add-term">{t("termLabel")} *</Label>
          <Input
            id="quick-add-term"
            autoFocus
            className="ltr-text h-11 text-base font-medium"
            placeholder={t("termPlaceholder")}
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            required
          />
        </div>

        {duplicateWord ? (
          <div className="rounded-xl border border-[var(--warning)]/30 bg-[var(--warning-soft)] p-3 text-xs">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warning)]" />
              <div className="flex-1 space-y-1">
                <p className="font-semibold text-[var(--fg)]">{t("duplicateTitle")}</p>
                <p className="text-[var(--fg-secondary)]">{t("duplicateDesc")}</p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="ltr-text font-semibold text-[var(--fg)]">
                    {duplicateWord.term}
                  </span>
                  {duplicateWord.translation ? (
                    <span className="text-[var(--fg-secondary)]">
                      — {duplicateWord.translation}
                    </span>
                  ) : null}
                  <StatusBadge status={duplicateWord.learningStatus} />
                </div>
              </div>
            </div>
          </div>
        ) : null}

        <div>
          <Label htmlFor="quick-add-translation">
            {t("translationLabel")}{" "}
            <span className="font-normal text-[var(--fg-muted)]">({tCommon("optional")})</span>
          </Label>
          <Input
            id="quick-add-translation"
            className="rtl-text"
            placeholder={t("translationPlaceholder")}
            value={translation}
            onChange={(e) => setTranslation(e.target.value)}
          />
        </div>

        {snapshot.collections.length > 0 ? (
          <div>
            <Label>{t("collectionsLabel")}</Label>
            <div className="flex flex-wrap gap-1.5">
              {snapshot.collections.map((col) => {
                const active = selectedCollections.includes(col.id);
                return (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => toggleCollection(col.id)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all cursor-pointer",
                      active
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
                );
              })}
            </div>
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => setShowMore((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg-secondary)] hover:text-[var(--fg)] cursor-pointer"
        >
          {showMore ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              {tCommon("lessDetails")}
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              {tCommon("moreDetails")}
            </>
          )}
        </button>

        {showMore ? (
          <div className="space-y-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)]/45 p-3.5">
            <div>
              <Label htmlFor="quick-add-context">{t("contextLabel")}</Label>
              <Textarea
                id="quick-add-context"
                className="ltr-text min-h-[72px]"
                placeholder={t("contextPlaceholder")}
                value={originalSentence}
                onChange={(e) => setOriginalSentence(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-1.5">
                  <Label htmlFor="quick-add-source" className="mb-0">
                    {t("sourceLabel")}
                  </Label>
                  <button
                    type="button"
                    onClick={() => setCreatingSource((v) => !v)}
                    className="text-[11px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    {creatingSource ? tCommon("cancel") : t("createNewSource")}
                  </button>
                </div>
                {creatingSource ? (
                  <div className="space-y-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5">
                    <Input
                      placeholder={t("newSourceTitle")}
                      value={newSourceTitle}
                      onChange={(e) => setNewSourceTitle(e.target.value)}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <Select
                        value={newSourceType}
                        onChange={(e) => setNewSourceType(e.target.value as SourceType)}
                      >
                        {SOURCE_TYPES.map((st) => (
                          <option key={st} value={st}>
                            {tSource(st)}
                          </option>
                        ))}
                      </Select>
                      <Input
                        placeholder={t("newSourceAuthor")}
                        value={newSourceAuthor}
                        onChange={(e) => setNewSourceAuthor(e.target.value)}
                      />
                    </div>
                  </div>
                ) : (
                  <Select
                    id="quick-add-source"
                    value={sourceId}
                    onChange={(e) => setSourceId(e.target.value)}
                  >
                    <option value="">{tCommon("none")}</option>
                    {snapshot.sources.map((src) => (
                      <option key={src.id} value={src.id}>
                        {src.title} ({tSource(src.type)})
                      </option>
                    ))}
                  </Select>
                )}
              </div>

              <div>
                <Label htmlFor="quick-add-page">{t("pageLabel")}</Label>
                <Input
                  id="quick-add-page"
                  type="number"
                  min={1}
                  placeholder={t("pagePlaceholder")}
                  value={pageNumber}
                  onChange={(e) => setPageNumber(e.target.value)}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="quick-add-def">{t("definitionLabel")}</Label>
              <Input
                id="quick-add-def"
                className="ltr-text"
                placeholder={t("definitionPlaceholder")}
                value={definition}
                onChange={(e) => setDefinition(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="quick-add-pron">{t("pronunciationLabel")}</Label>
                <Input
                  id="quick-add-pron"
                  className="ltr-text"
                  placeholder={t("pronunciationPlaceholder")}
                  value={pronunciation}
                  onChange={(e) => setPronunciation(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="quick-add-status">{t("statusLabel")}</Label>
                <Select
                  id="quick-add-status"
                  value={learningStatus}
                  onChange={(e) => setLearningStatus(e.target.value as LearningStatus)}
                >
                  <option value="new">{tStatus("new")}</option>
                  <option value="learning">{tStatus("learning")}</option>
                  <option value="known">{tStatus("known")}</option>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="quick-add-example">{t("exampleLabel")}</Label>
              <Input
                id="quick-add-example"
                className="ltr-text"
                placeholder={t("examplePlaceholder")}
                value={exampleSentence}
                onChange={(e) => setExampleSentence(e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="quick-add-tags">{t("tagsLabel")}</Label>
              <Input
                id="quick-add-tags"
                placeholder={tCommon("tagsPlaceholder")}
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="quick-add-notes">{t("notesLabel")}</Label>
              <Textarea
                id="quick-add-notes"
                className="min-h-[64px]"
                placeholder={t("notesPlaceholder")}
                value={personalNotes}
                onChange={(e) => setPersonalNotes(e.target.value)}
              />
            </div>
          </div>
        ) : null}

        {formError ? (
          <p className="text-xs font-medium text-[var(--danger)]">{formError}</p>
        ) : null}

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={close}>
            {tCommon("cancel")}
          </Button>
          <Button type="submit" disabled={submitting}>
            <Plus className="h-4 w-4" />
            {duplicateWord ? t("linkToExisting") : t("saveWord")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
