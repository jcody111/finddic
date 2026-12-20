"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import {
  Bold,
  Check,
  FilePenLine,
  Heading2,
  Italic,
  List,
  Plus,
  Quote,
  Sparkles,
  Trash2,
} from "lucide-react";
import { extractVocabularyCandidates, type ExtractedCandidate } from "@lexora/core";
import { extractSentenceAroundSelection, stripHtml } from "@lexora/utils";
import type { DocumentType } from "@lexora/types";
import { useLexoraStore } from "@/store/use-lexora-store";
import { Button, Card, EmptyState, Input, Modal, Select } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

const DOC_TYPES: DocumentType[] = ["note", "article", "excerpt", "transcript", "other"];

export function TiptapEditorClient() {
  const searchParams = useSearchParams();
  const initialDocParam = searchParams.get("doc");

  const t = useTranslations("editor");
  const tCommon = useTranslations("common");
  const tSource = useTranslations("sourceTypes");

  const snapshot = useLexoraStore((s) => s.snapshot);
  const createDocument = useLexoraStore((s) => s.createDocument);
  const updateDocument = useLexoraStore((s) => s.updateDocument);
  const deleteDocument = useLexoraStore((s) => s.deleteDocument);
  const openQuickAdd = useLexoraStore((s) => s.openQuickAdd);
  const quickAddWord = useLexoraStore((s) => s.quickAddWord);
  const pushToast = useLexoraStore((s) => s.pushToast);

  const [activeId, setActiveId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [docType, setDocType] = useState<DocumentType>("note");
  const [sourceId, setSourceId] = useState("");
  const [saveState, setSaveState] = useState<"saved" | "saving">("saved");
  const [selectedText, setSelectedText] = useState("");
  const [extractOpen, setExtractOpen] = useState(false);
  const [candidates, setCandidates] = useState<ExtractedCandidate[]>([]);
  const [pickedTerms, setPickedTerms] = useState<string[]>([]);
  const [savingBatch, setSavingBatch] = useState(false);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeIdRef = useRef<string | null>(null);
  activeIdRef.current = activeId;

  const activeDoc = useMemo(
    () => snapshot.documents.find((d) => d.id === activeId) ?? null,
    [snapshot.documents, activeId],
  );

  // Pick initial doc on load
  useEffect(() => {
    if (activeId) return;
    if (initialDocParam && snapshot.documents.some((d) => d.id === initialDocParam)) {
      setActiveId(initialDocParam);
    } else if (snapshot.documents[0]) {
      setActiveId(snapshot.documents[0].id);
    }
  }, [initialDocParam, snapshot.documents, activeId]);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: t("selectHint"),
      }),
    ],
    content: "",
    immediatelyRender: false,
    onSelectionUpdate: ({ editor: ed }) => {
      const { from, to } = ed.state.selection;
      if (from === to) {
        setSelectedText("");
        return;
      }
      const text = ed.state.doc.textBetween(from, to, " ").trim();
      setSelectedText(text.length <= 200 ? text : "");
    },
    onUpdate: ({ editor: ed }) => {
      const currentId = activeIdRef.current;
      if (!currentId) return;
      const html = ed.getHTML();
      setSaveState("saving");
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(async () => {
        await updateDocument(currentId, {
          content: html,
          plainText: stripHtml(html),
        });
        setSaveState("saved");
      }, 450);
    },
  });

  // Sync editor contents when active document switches
  useEffect(() => {
    if (!activeDoc || !editor) return;
    setTitle(activeDoc.title);
    setDocType(activeDoc.type);
    setSourceId(activeDoc.sourceId ?? "");
    if (editor.getHTML() !== activeDoc.content) {
      editor.commands.setContent(activeDoc.content, false);
    }
    setSelectedText("");
  }, [activeDoc?.id, editor]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  const handleNewDoc = async () => {
    const id = await createDocument({
      title: t("untitled"),
      type: "note",
      content: "<p></p>",
    });
    setActiveId(id);
  };

  const handleMetaChange = async (patch: {
    title?: string;
    type?: DocumentType;
    sourceId?: string;
  }) => {
    if (!activeId) return;
    if (patch.title !== undefined) setTitle(patch.title);
    if (patch.type !== undefined) setDocType(patch.type);
    if (patch.sourceId !== undefined) setSourceId(patch.sourceId);
    setSaveState("saving");
    await updateDocument(activeId, {
      ...patch,
      sourceId: patch.sourceId === "" ? undefined : patch.sourceId,
    });
    setSaveState("saved");
  };

  const handleDeleteDoc = async () => {
    if (!activeId) return;
    if (!window.confirm(t("deleteDocConfirm"))) return;
    const next = snapshot.documents.find((d) => d.id !== activeId);
    await deleteDocument(activeId);
    setActiveId(next?.id ?? null);
    pushToast(tCommon("deletedSuccessfully"), "success");
  };

  const handleCaptureSelected = () => {
    if (!editor || !selectedText.trim()) return;
    const fullText = editor.getText();
    const { from } = editor.state.selection;
    const sentence = extractSentenceAroundSelection(fullText, selectedText, from);
    const linkedSource = snapshot.sources.find((s) => s.id === sourceId);

    openQuickAdd({
      term: selectedText.trim(),
      originalSentence: sentence && sentence !== selectedText.trim() ? sentence : undefined,
      sourceId: sourceId || undefined,
      sourceLabel: linkedSource?.title ?? title,
    });
  };

  const handleOpenExtract = () => {
    const plain = editor?.getText() ?? activeDoc?.plainText ?? "";
    const existingSet = new Set(snapshot.words.map((w) => w.normalizedTerm));
    const found = extractVocabularyCandidates(plain, existingSet, {
      minLength: 5,
      limit: 24,
    });
    setCandidates(found);
    setPickedTerms(found.slice(0, 6).map((c) => c.normalizedTerm));
    setExtractOpen(true);
  };

  const togglePicked = (norm: string) => {
    setPickedTerms((prev) =>
      prev.includes(norm) ? prev.filter((item) => item !== norm) : [...prev, norm],
    );
  };

  const handleSaveExtracted = async () => {
    const chosen = candidates.filter((c) => pickedTerms.includes(c.normalizedTerm));
    if (chosen.length === 0) return;
    setSavingBatch(true);
    try {
      for (const item of chosen) {
        await quickAddWord({
          term: item.term,
          sourceId: sourceId || undefined,
          originalSentence: item.sentence,
        });
      }
      pushToast(t("extractedToast", { count: chosen.length }), "success");
      setExtractOpen(false);
    } finally {
      setSavingBatch(false);
    }
  };

  const wordCount = useMemo(() => {
    const plain = editor?.getText() ?? activeDoc?.plainText ?? "";
    const trimmed = plain.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  }, [editor?.state.doc, activeDoc?.plainText]); // eslint-disable-line react-hooks/exhaustive-deps

  const toolbarBtn = (
    active: boolean,
    onClick: () => void,
    icon: React.ReactNode,
    label: string,
  ) => (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={cn(
        "flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer",
        active
          ? "bg-[var(--accent-soft)] text-[var(--accent)]"
          : "text-[var(--fg-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]",
      )}
    >
      {icon}
    </button>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--fg)]">
            {t("title")}
          </h1>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">{t("subtitle")}</p>
        </div>
        <Button onClick={handleNewDoc} className="self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          {t("newDocument")}
        </Button>
      </div>

      {snapshot.documents.length === 0 ? (
        <EmptyState
          icon={<FilePenLine className="h-5 w-5" />}
          title={t("emptyDocTitle")}
          description={t("emptyDocDesc")}
          action={
            <Button onClick={handleNewDoc}>
              <Plus className="h-4 w-4" />
              {t("newDocument")}
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 items-start">
          {/* Document list */}
          <Card className="p-2.5 space-y-1 lg:sticky lg:top-6">
            <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
              {t("savedDocs")}
            </p>
            {snapshot.documents.map((doc) => {
              const active = doc.id === activeId;
              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => setActiveId(doc.id)}
                  className={cn(
                    "w-full rounded-lg px-2.5 py-2 text-start transition-colors cursor-pointer",
                    active
                      ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "hover:bg-[var(--surface-muted)] text-[var(--fg)]",
                  )}
                >
                  <p className="truncate text-xs font-semibold">{doc.title}</p>
                  <p className="mt-0.5 text-[10px] text-[var(--fg-muted)]">
                    {t(`docTypes.${doc.type}`)}
                  </p>
                </button>
              );
            })}
          </Card>

          {/* Main editor */}
          <div className="lg:col-span-3 space-y-3">
            <Card className="p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                <Input
                  className="flex-1 text-base font-semibold border-transparent bg-transparent px-1 focus:border-[var(--border)] focus:bg-[var(--surface)]"
                  placeholder={t("docTitlePlaceholder")}
                  value={title}
                  onChange={(e) => void handleMetaChange({ title: e.target.value })}
                />
                <div className="flex items-center gap-2 shrink-0">
                  <Select
                    className="h-9 w-32 text-xs"
                    value={docType}
                    onChange={(e) =>
                      void handleMetaChange({ type: e.target.value as DocumentType })
                    }
                  >
                    {DOC_TYPES.map((dt) => (
                      <option key={dt} value={dt}>
                        {t(`docTypes.${dt}`)}
                      </option>
                    ))}
                  </Select>
                  <Button
                    variant="danger"
                    size="icon"
                    onClick={handleDeleteDoc}
                    aria-label={t("deleteDoc")}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-y border-[var(--border-subtle)] py-2">
                <div className="flex items-center gap-1">
                  {toolbarBtn(
                    Boolean(editor?.isActive("bold")),
                    () => editor?.chain().focus().toggleBold().run(),
                    <Bold className="h-4 w-4" />,
                    t("bold"),
                  )}
                  {toolbarBtn(
                    Boolean(editor?.isActive("italic")),
                    () => editor?.chain().focus().toggleItalic().run(),
                    <Italic className="h-4 w-4" />,
                    t("italic"),
                  )}
                  {toolbarBtn(
                    Boolean(editor?.isActive("heading", { level: 2 })),
                    () => editor?.chain().focus().toggleHeading({ level: 2 }).run(),
                    <Heading2 className="h-4 w-4" />,
                    t("heading"),
                  )}
                  {toolbarBtn(
                    Boolean(editor?.isActive("bulletList")),
                    () => editor?.chain().focus().toggleBulletList().run(),
                    <List className="h-4 w-4" />,
                    t("bulletList"),
                  )}
                  {toolbarBtn(
                    Boolean(editor?.isActive("blockquote")),
                    () => editor?.chain().focus().toggleBlockquote().run(),
                    <Quote className="h-4 w-4" />,
                    t("quote"),
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Button variant="secondary" size="sm" onClick={handleOpenExtract}>
                    <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
                    {t("extractWords")}
                  </Button>
                  <Select
                    className="h-8 w-44 text-xs"
                    value={sourceId}
                    onChange={(e) => void handleMetaChange({ sourceId: e.target.value })}
                  >
                    <option value="">{t("noSource")}</option>
                    {snapshot.sources.map((src) => (
                      <option key={src.id} value={src.id}>
                        {src.title} ({tSource(src.type)})
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              {/* Contextual capture bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--surface-muted)]/60 px-3 py-2 text-xs">
                {selectedText ? (
                  <>
                    <span className="min-w-0 truncate">
                      <span className="text-[var(--fg-muted)] me-1.5">Selected:</span>
                      <strong className="ltr-text text-[var(--accent)]">
                        {selectedText}
                      </strong>
                    </span>
                    <Button size="sm" onClick={handleCaptureSelected}>
                      <Plus className="h-3.5 w-3.5" />
                      {t("saveSelected")}
                    </Button>
                  </>
                ) : (
                  <span className="text-[var(--fg-muted)]">{t("selectHint")}</span>
                )}
              </div>

              {/* Tiptap editable surface */}
              <div className="lexora-tiptap px-1 pt-2">
                <EditorContent editor={editor} />
              </div>

              <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 text-[11px] text-[var(--fg-muted)]">
                <span>{t("wordCount", { count: wordCount })}</span>
                <span>{saveState === "saving" ? t("saving") : t("autoSaved")}</span>
              </div>
            </Card>
          </div>
        </div>
      )}

      <Modal
        open={extractOpen}
        onClose={() => setExtractOpen(false)}
        title={t("extractModalTitle")}
        subtitle={t("extractModalSubtitle")}
        maxWidth="max-w-xl"
      >
        {candidates.length === 0 ? (
          <p className="py-6 text-center text-xs text-[var(--fg-muted)]">
            {t("extractEmpty")}
          </p>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-end gap-3 text-xs">
              <button
                type="button"
                onClick={() => setPickedTerms(candidates.map((c) => c.normalizedTerm))}
                className="font-medium text-[var(--accent)] hover:underline cursor-pointer"
              >
                {t("selectAll")}
              </button>
              <button
                type="button"
                onClick={() => setPickedTerms([])}
                className="text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                {t("clearSelection")}
              </button>
            </div>

            <div className="max-h-[50vh] overflow-y-auto space-y-2 pe-1">
              {candidates.map((item) => {
                const checked = pickedTerms.includes(item.normalizedTerm);
                return (
                  <button
                    key={item.normalizedTerm}
                    type="button"
                    onClick={() => togglePicked(item.normalizedTerm)}
                    className={cn(
                      "w-full rounded-xl border p-3 text-start transition-colors cursor-pointer",
                      checked
                        ? "border-[var(--accent)] bg-[var(--accent-soft)]/50"
                        : "border-[var(--border)] bg-[var(--bg)] hover:bg-[var(--surface-muted)]",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="ltr-text text-sm font-semibold text-[var(--fg)]">
                        {item.term}
                      </span>
                      <span
                        className={cn(
                          "flex h-5 w-5 items-center justify-center rounded-md border",
                          checked
                            ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                            : "border-[var(--border)] bg-[var(--surface)]",
                        )}
                      >
                        {checked ? <Check className="h-3.5 w-3.5" /> : null}
                      </span>
                    </div>
                    <p className="ltr-text mt-1 text-xs italic text-[var(--fg-secondary)] line-clamp-2">
                      {item.sentence}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setExtractOpen(false)}>
                {tCommon("cancel")}
              </Button>
              <Button
                disabled={pickedTerms.length === 0 || savingBatch}
                onClick={() => void handleSaveExtracted()}
              >
                <Plus className="h-4 w-4" />
                {t("saveSelectedCount", { count: pickedTerms.length })}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
