"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  BookMarked,
  Check,
  Edit3,
  Plus,
  Quote,
  Trash2,
  X,
} from "lucide-react";
import { formatShortDate, parseTagsInput } from "@lexora/utils";
import type { LearningStatus, SourceType } from "@lexora/types";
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
import { StatusBadge } from "@/components/ui/status-badge";
import { PronounceButton } from "@/components/vocabulary/pronounce-button";
import { cn } from "@/lib/utils";

export default function WordDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const t = useTranslations("wordDetail");
  const tVocab = useTranslations("vocabulary");
  const tCommon = useTranslations("common");
  const tStatus = useTranslations("status");
  const tSource = useTranslations("sourceTypes");
  const tQuick = useTranslations("quickAdd");
  const tReview = useTranslations("review");

  const snapshot = useLexoraStore((s) => s.snapshot);
  const locale = useLexoraStore((s) => s.locale);
  const updateWord = useLexoraStore((s) => s.updateWord);
  const deleteWord = useLexoraStore((s) => s.deleteWord);
  const linkWordCollection = useLexoraStore((s) => s.linkWordCollection);
  const unlinkWordCollection = useLexoraStore((s) => s.unlinkWordCollection);
  const addWordContext = useLexoraStore((s) => s.addWordContext);
  const removeWordContext = useLexoraStore((s) => s.removeWordContext);
  const pushToast = useLexoraStore((s) => s.pushToast);

  const word = snapshot.words.find((w) => w.id === params.id) ?? null;
  const reviewState = snapshot.reviewStates.find((rs) => rs.wordId === params.id) ?? null;

  const [editing, setEditing] = useState(false);
  const [term, setTerm] = useState("");
  const [translation, setTranslation] = useState("");
  const [definition, setDefinition] = useState("");
  const [pronunciation, setPronunciation] = useState("");
  const [exampleSentence, setExampleSentence] = useState("");
  const [personalNotes, setPersonalNotes] = useState("");
  const [tagsInput, setTagsInput] = useState("");

  const [contextModalOpen, setContextModalOpen] = useState(false);
  const [ctxSourceId, setCtxSourceId] = useState("");
  const [ctxNewSourceTitle, setCtxNewSourceTitle] = useState("");
  const [ctxNewSourceType, setCtxNewSourceType] = useState<SourceType>("book");
  const [ctxSentence, setCtxSentence] = useState("");
  const [ctxPage, setCtxPage] = useState("");

  useEffect(() => {
    if (!word) return;
    setTerm(word.term);
    setTranslation(word.translation ?? "");
    setDefinition(word.definition ?? "");
    setPronunciation(word.pronunciation ?? "");
    setExampleSentence(word.exampleSentence ?? "");
    setPersonalNotes(word.personalNotes ?? "");
    setTagsInput(word.tags.join(", "));
  }, [word, editing]);

  if (!word) {
    return (
      <EmptyState
        icon={<BookMarked className="h-5 w-5" />}
        title={t("notFound")}
        description={t("notFoundDesc")}
        action={
          <Link href="/vocabulary">
            <Button variant="secondary">{t("backToVocab")}</Button>
          </Link>
        }
      />
    );
  }

  const handleStatusChange = async (next: LearningStatus) => {
    await updateWord(word.id, { learningStatus: next });
    pushToast(tCommon("savedSuccessfully"), "success");
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateWord(word.id, {
        term: term.trim(),
        translation: translation.trim() || undefined,
        definition: definition.trim() || undefined,
        pronunciation: pronunciation.trim() || undefined,
        exampleSentence: exampleSentence.trim() || undefined,
        personalNotes: personalNotes.trim() || undefined,
        tags: parseTagsInput(tagsInput),
      });
      setEditing(false);
      pushToast(tCommon("savedSuccessfully"), "success");
    } catch (err) {
      pushToast(err instanceof Error ? err.message : tCommon("somethingWentWrong"), "error");
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(tVocab("deleteConfirm", { term: word.term }))) return;
    await deleteWord(word.id);
    pushToast(tCommon("deletedSuccessfully"), "success");
    router.push("/vocabulary");
  };

  const handleAddContext = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctxSourceId && !ctxNewSourceTitle.trim()) return;
    const parsedPage = ctxPage.trim() ? Number.parseInt(ctxPage.trim(), 10) : undefined;
    try {
      await addWordContext({
        wordId: word.id,
        sourceId: ctxSourceId || undefined,
        newSource:
          !ctxSourceId && ctxNewSourceTitle.trim()
            ? { title: ctxNewSourceTitle.trim(), type: ctxNewSourceType }
            : undefined,
        originalSentence: ctxSentence.trim() || undefined,
        pageNumber: parsedPage && parsedPage > 0 ? parsedPage : undefined,
      });
      setContextModalOpen(false);
      setCtxSourceId("");
      setCtxNewSourceTitle("");
      setCtxSentence("");
      setCtxPage("");
      pushToast(tCommon("savedSuccessfully"), "success");
    } catch (err) {
      pushToast(err instanceof Error ? err.message : tCommon("somethingWentWrong"), "error");
    }
  };

  const statuses: LearningStatus[] = ["new", "learning", "known"];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-5 max-w-4xl"
    >
      <Link
        href="/vocabulary"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
      >
        <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
        {t("backToVocab")}
      </Link>

      {/* Main header card */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="ltr-text text-3xl font-bold tracking-tight text-[var(--fg)]">
                {word.term}
              </h1>
              <PronounceButton term={word.term} label={tReview("pronounce")} size="md" />
              <StatusBadge status={word.learningStatus} />
            </div>
            {word.pronunciation ? (
              <p className="ltr-text mt-1 text-sm text-[var(--fg-muted)]">
                {word.pronunciation}
              </p>
            ) : null}
            {word.translation ? (
              <p className="rtl-text mt-3 text-lg font-semibold text-[var(--accent)]">
                {word.translation}
              </p>
            ) : null}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
              <Edit3 className="h-3.5 w-3.5" />
              {t("editDetails")}
            </Button>
            <Button
              variant="danger"
              size="icon"
              onClick={handleDelete}
              aria-label={tCommon("delete")}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Status switcher */}
        <div className="mt-5 flex flex-wrap items-center gap-2 pt-4 border-t border-[var(--border-subtle)]">
          <span className="text-xs font-medium text-[var(--fg-muted)] me-1">
            {t("status")}:
          </span>
          {statuses.map((st) => {
            const active = word.learningStatus === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => handleStatusChange(st)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                  active
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--border)] text-[var(--fg-secondary)] hover:bg-[var(--surface-muted)]",
                )}
              >
                {active ? <Check className="h-3 w-3" /> : null}
                {tStatus(st)}
              </button>
            );
          })}
          <span className="ms-auto text-[11px] text-[var(--fg-muted)]">
            {reviewState ? (
              <span className="me-3">
                {tReview("nextReview")}:{" "}
                {new Date(reviewState.dueAt).getTime() <= Date.now()
                  ? tReview("dueNowBadge")
                  : formatShortDate(reviewState.dueAt, locale)}
              </span>
            ) : null}
            {tCommon("created")} {formatShortDate(word.createdAt, locale)}
          </span>
        </div>
      </Card>

      {/* Details grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          {/* Definition & Example */}
          <Card className="p-5 space-y-4">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
                {t("definition")}
              </h2>
              {word.definition ? (
                <p className="ltr-text mt-1.5 text-sm leading-relaxed text-[var(--fg)]">
                  {word.definition}
                </p>
              ) : (
                <p className="mt-1.5 text-xs text-[var(--fg-muted)] italic">
                  {t("missingHint")}
                </p>
              )}
            </div>

            {word.exampleSentence ? (
              <div className="pt-3 border-t border-[var(--border-subtle)]">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
                  {t("example")}
                </h2>
                <p className="ltr-text mt-1.5 text-sm italic text-[var(--fg-secondary)]">
                  “{word.exampleSentence}”
                </p>
              </div>
            ) : null}

            {word.personalNotes ? (
              <div className="pt-3 border-t border-[var(--border-subtle)]">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
                  {t("notes")}
                </h2>
                <p className="mt-1.5 text-sm whitespace-pre-wrap text-[var(--fg-secondary)]">
                  {word.personalNotes}
                </p>
              </div>
            ) : null}

            {word.tags.length > 0 ? (
              <div className="pt-3 border-t border-[var(--border-subtle)]">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--fg-muted)] mb-2">
                  {t("tags")}
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {word.tags.map((tag) => (
                    <Badge key={tag}>#{tag}</Badge>
                  ))}
                </div>
              </div>
            ) : null}
          </Card>

          {/* Sources & Original Context */}
          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[var(--fg)]">{t("sources")}</h2>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setContextModalOpen(true)}
              >
                <Plus className="h-3.5 w-3.5" />
                {t("addContext")}
              </Button>
            </div>

            {word.sources.length === 0 ? (
              <p className="text-xs text-[var(--fg-muted)] py-4">{t("noContext")}</p>
            ) : (
              <div className="space-y-3">
                {word.sources.map((ws) => (
                  <div
                    key={ws.id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg)] p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <SourceIcon
                          type={ws.source?.type ?? "other"}
                          className="h-4 w-4 shrink-0 text-[var(--accent)]"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[var(--fg)] truncate">
                            {ws.source?.title ?? "Source"}
                          </p>
                          <p className="text-[11px] text-[var(--fg-muted)]">
                            {ws.source ? tSource(ws.source.type) : ""}
                            {ws.source?.author ? ` · ${ws.source.author}` : ""}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {ws.pageNumber ? (
                          <Badge>{t("pageBadge", { page: ws.pageNumber })}</Badge>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => removeWordContext(ws.id)}
                          className="rounded p-1 text-[var(--fg-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors cursor-pointer"
                          title={t("removeSource")}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {ws.originalSentence ? (
                      <div className="flex items-start gap-2 rounded-lg bg-[var(--surface)] border border-[var(--border-subtle)] p-2.5">
                        <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--fg-muted)]" />
                        <p className="ltr-text text-xs leading-relaxed italic text-[var(--fg-secondary)]">
                          {ws.originalSentence}
                        </p>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Collections side panel */}
        <Card className="p-5 h-fit space-y-3">
          <h2 className="text-sm font-semibold text-[var(--fg)]">{t("collections")}</h2>
          {snapshot.collections.length === 0 ? (
            <p className="text-xs text-[var(--fg-muted)]">{t("noCollections")}</p>
          ) : (
            <div className="space-y-1.5">
              {snapshot.collections.map((col) => {
                const linked = word.collectionIds.includes(col.id);
                return (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() =>
                      linked
                        ? unlinkWordCollection(word.id, col.id)
                        : linkWordCollection(word.id, col.id)
                    }
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer",
                      linked
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "border-[var(--border)] text-[var(--fg-secondary)] hover:bg-[var(--surface-muted)]",
                    )}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: col.color ?? "#4F46E5" }}
                      />
                      <span className="truncate">{col.title}</span>
                    </span>
                    {linked ? <Check className="h-3.5 w-3.5 shrink-0" /> : <Plus className="h-3.5 w-3.5 shrink-0 opacity-60" />}
                  </button>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Edit word modal */}
      <Modal open={editing} onClose={() => setEditing(false)} title={t("editDetails")}>
        <form onSubmit={handleSaveEdit} className="space-y-3.5">
          <div>
            <Label htmlFor="edit-term">{tQuick("termLabel")} *</Label>
            <Input
              id="edit-term"
              className="ltr-text"
              required
              value={term}
              onChange={(e) => setTerm(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="edit-trans">{t("translation")}</Label>
            <Input
              id="edit-trans"
              className="rtl-text"
              value={translation}
              onChange={(e) => setTranslation(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="edit-def">{t("definition")}</Label>
            <Textarea
              id="edit-def"
              className="ltr-text min-h-[72px]"
              value={definition}
              onChange={(e) => setDefinition(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="edit-pron">{t("pronunciation")}</Label>
            <Input
              id="edit-pron"
              className="ltr-text"
              value={pronunciation}
              onChange={(e) => setPronunciation(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="edit-example">{t("example")}</Label>
            <Textarea
              id="edit-example"
              className="ltr-text min-h-[64px]"
              value={exampleSentence}
              onChange={(e) => setExampleSentence(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="edit-tags">{t("tags")}</Label>
            <Input
              id="edit-tags"
              placeholder={tCommon("tagsPlaceholder")}
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="edit-notes">{t("notes")}</Label>
            <Textarea
              id="edit-notes"
              className="min-h-[72px]"
              value={personalNotes}
              onChange={(e) => setPersonalNotes(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setEditing(false)}>
              {tCommon("cancel")}
            </Button>
            <Button type="submit">{tCommon("save")}</Button>
          </div>
        </form>
      </Modal>

      {/* Add source context modal */}
      <Modal
        open={contextModalOpen}
        onClose={() => setContextModalOpen(false)}
        title={t("addContext")}
      >
        <form onSubmit={handleAddContext} className="space-y-3.5">
          <div>
            <Label htmlFor="ctx-source">{tQuick("sourceLabel")}</Label>
            <Select
              id="ctx-source"
              value={ctxSourceId}
              onChange={(e) => setCtxSourceId(e.target.value)}
            >
              <option value="">{tQuick("createNewSource")}</option>
              {snapshot.sources.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} ({tSource(s.type)})
                </option>
              ))}
            </Select>
          </div>

          {!ctxSourceId ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Input
                placeholder={t("sourceTitlePlaceholder")}
                required={!ctxSourceId}
                value={ctxNewSourceTitle}
                onChange={(e) => setCtxNewSourceTitle(e.target.value)}
              />
              <Select
                value={ctxNewSourceType}
                onChange={(e) => setCtxNewSourceType(e.target.value as SourceType)}
              >
                {SOURCE_TYPES.map((st) => (
                  <option key={st} value={st}>
                    {tSource(st)}
                  </option>
                ))}
              </Select>
            </div>
          ) : null}

          <div>
            <Label htmlFor="ctx-sentence">{tQuick("contextLabel")}</Label>
            <Textarea
              id="ctx-sentence"
              className="ltr-text"
              placeholder={t("sentencePlaceholder")}
              value={ctxSentence}
              onChange={(e) => setCtxSentence(e.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="ctx-page">{tQuick("pageLabel")}</Label>
            <Input
              id="ctx-page"
              type="number"
              min={1}
              placeholder="42"
              value={ctxPage}
              onChange={(e) => setCtxPage(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setContextModalOpen(false)}>
              {tCommon("cancel")}
            </Button>
            <Button type="submit">{tCommon("save")}</Button>
          </div>
        </form>
      </Modal>
    </motion.div>
  );
}
