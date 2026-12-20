"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  Plus,
  Search,
  Trash2,
  Upload,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { extractSentenceAroundSelection } from "@lexora/utils";
import type { StoredFileMeta } from "@lexora/types";
import {
  deleteLocalPdfFile,
  getLocalPdfBlob,
  listLocalPdfFiles,
  saveLocalPdfFile,
} from "@/lib/services";
import { useLexoraStore } from "@/store/use-lexora-store";
import { Badge, Button, Card, EmptyState, Input } from "@/components/ui/primitives";
import { StatusBadge } from "@/components/ui/status-badge";

type PdfJsLib = typeof import("pdfjs-dist");

interface SearchHit {
  pageNumber: number;
  snippet: string;
}

export function PdfReaderClient() {
  const t = useTranslations("reader");
  const tCommon = useTranslations("common");

  const openQuickAdd = useLexoraStore((s) => s.openQuickAdd);
  const refresh = useLexoraStore((s) => s.refresh);
  const pushToast = useLexoraStore((s) => s.pushToast);
  const words = useLexoraStore((s) => s.snapshot.words);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textLayerRef = useRef<HTMLDivElement | null>(null);
  const pdfjsRef = useRef<PdfJsLib | null>(null);

  const [savedFiles, setSavedFiles] = useState<StoredFileMeta[]>([]);
  const [activeFile, setActiveFile] = useState<StoredFileMeta | null>(null);
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1.25);
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [pageText, setPageText] = useState("");
  const [hasTextLayer, setHasTextLayer] = useState(true);

  const [selectedText, setSelectedText] = useState("");
  const [manualTerm, setManualTerm] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchHits, setSearchHits] = useState<SearchHit[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  const loadFileList = useCallback(async () => {
    const list = await listLocalPdfFiles();
    setSavedFiles(list);
  }, []);

  useEffect(() => {
    void loadFileList();
  }, [loadFileList]);

  const ensurePdfJs = useCallback(async (): Promise<PdfJsLib> => {
    if (pdfjsRef.current) return pdfjsRef.current;
    const lib = await import("pdfjs-dist");
    lib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    pdfjsRef.current = lib;
    return lib;
  }, []);

  const openStoredPdf = useCallback(
    async (meta: StoredFileMeta) => {
      setLoadingPdf(true);
      setPdfError(null);
      setSearchHits([]);
      setSelectedText("");
      try {
        const blob = await getLocalPdfBlob(meta.id);
        if (!blob) throw new Error("PDF data not found locally");
        const pdfjs = await ensurePdfJs();
        const task = pdfjs.getDocument({ data: blob.data.slice(0) });
        const doc = await task.promise;
        setPdfDoc(doc);
        setActiveFile(meta);
        setNumPages(doc.numPages);
        setPageNumber(1);
      } catch (err) {
        setPdfError(err instanceof Error ? err.message : t("pdfError"));
      } finally {
        setLoadingPdf(false);
      }
    },
    [ensurePdfJs, t],
  );

  const handleFileUpload = async (file: File) => {
    if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
      pushToast(t("pdfError"), "error");
      return;
    }
    setLoadingPdf(true);
    setPdfError(null);
    try {
      const { fileMeta } = await saveLocalPdfFile(file);
      await refresh();
      await loadFileList();
      await openStoredPdf(fileMeta);
    } catch (err) {
      setPdfError(err instanceof Error ? err.message : t("pdfError"));
      setLoadingPdf(false);
    }
  };

  // Render active page + selectable text layer
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current || !textLayerRef.current) return;
    let cancelled = false;
    let renderTask: { cancel: () => void; promise: Promise<void> } | null = null;

    const renderPage = async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        const textContainer = textLayerRef.current;
        if (!canvas || !textContainer) return;

        const dpr = window.devicePixelRatio || 1;
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${viewport.width}px`;
        canvas.style.height = `${viewport.height}px`;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        renderTask = page.render({ canvasContext: ctx, viewport });
        await renderTask.promise;
        if (cancelled) return;

        const textContent = await page.getTextContent();
        if (cancelled) return;

        const combinedText = textContent.items
          .map((item) => ("str" in item ? item.str : ""))
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();
        setPageText(combinedText);
        setHasTextLayer(combinedText.length > 0);

        textContainer.innerHTML = "";
        textContainer.style.width = `${viewport.width}px`;
        textContainer.style.height = `${viewport.height}px`;

        const pdfjs = await ensurePdfJs();
        const queryLower = searchQuery.trim().toLowerCase();

        for (const item of textContent.items) {
          if (!("str" in item) || !item.str.trim()) continue;
          const tx = pdfjs.Util.transform(viewport.transform, item.transform);
          const fontHeight = Math.hypot(tx[2] ?? 0, tx[3] ?? 0);
          const angle = Math.atan2(tx[1] ?? 0, tx[0] ?? 0);
          const span = document.createElement("span");
          span.textContent = item.str;
          span.style.left = `${tx[4] ?? 0}px`;
          span.style.top = `${(tx[5] ?? 0) - fontHeight}px`;
          span.style.fontSize = `${fontHeight}px`;
          span.style.fontFamily = item.fontName || "sans-serif";
          if (angle !== 0) {
            span.style.transform = `rotate(${angle}rad)`;
          }
          if (queryLower && item.str.toLowerCase().includes(queryLower)) {
            span.classList.add("pdf-highlight");
          }
          textContainer.appendChild(span);
        }
      } catch (err) {
        // Ignore cancellation errors during quick page flips
        const name = err instanceof Error ? err.name : "";
        if (name !== "RenderingCancelledException") {
          setPdfError(err instanceof Error ? err.message : t("pdfError"));
        }
      }
    };

    void renderPage();

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [pdfDoc, pageNumber, scale, searchQuery, ensurePdfJs, t]);

  const handleTextSelection = () => {
    const sel = window.getSelection()?.toString().trim() ?? "";
    if (sel.length > 0 && sel.length <= 200) {
      setSelectedText(sel);
    }
  };

  const captureWord = (termToSave: string) => {
    const clean = termToSave.trim();
    if (!clean) return;
    const sentence = extractSentenceAroundSelection(pageText, clean);
    openQuickAdd({
      term: clean,
      originalSentence: sentence && sentence !== clean ? sentence : undefined,
      pageNumber,
      sourceId: activeFile?.sourceId,
      sourceLabel: activeFile
        ? `${activeFile.name.replace(/\.pdf$/i, "")} · ${tCommon("page")} ${pageNumber}`
        : undefined,
    });
    setManualTerm("");
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pdfDoc || !searchQuery.trim()) {
      setSearchHits([]);
      return;
    }
    setSearching(true);
    try {
      const q = searchQuery.trim().toLowerCase();
      const hits: SearchHit[] = [];
      for (let i = 1; i <= pdfDoc.numPages; i++) {
        const page = await pdfDoc.getPage(i);
        const content = await page.getTextContent();
        const text = content.items
          .map((it) => ("str" in it ? it.str : ""))
          .join(" ")
          .replace(/\s+/g, " ");
        const idx = text.toLowerCase().indexOf(q);
        if (idx !== -1) {
          const start = Math.max(0, idx - 32);
          const end = Math.min(text.length, idx + q.length + 48);
          hits.push({
            pageNumber: i,
            snippet: `${start > 0 ? "…" : ""}${text.slice(start, end)}${end < text.length ? "…" : ""}`,
          });
        }
      }
      setSearchHits(hits);
      if (hits[0]) setPageNumber(hits[0].pageNumber);
    } finally {
      setSearching(false);
    }
  };

  const handleRemoveFile = async (meta: StoredFileMeta) => {
    if (!window.confirm(tCommon("confirmDelete"))) return;
    await deleteLocalPdfFile(meta.id);
    if (activeFile?.id === meta.id) {
      setActiveFile(null);
      setPdfDoc(null);
      setNumPages(0);
    }
    await loadFileList();
    pushToast(tCommon("deletedSuccessfully"), "success");
  };

  const wordsFromThisSource = useMemo(() => {
    if (!activeFile?.sourceId) return [];
    return words.filter((w) => w.sources.some((s) => s.sourceId === activeFile.sourceId));
  }, [words, activeFile?.sourceId]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--fg)]">
            {t("title")}
          </h1>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">{t("subtitle")}</p>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFileUpload(file);
              e.target.value = "";
            }}
          />
          <Button onClick={() => fileInputRef.current?.click()}>
            <Upload className="h-4 w-4" />
            {activeFile ? t("changePdf") : t("uploadPdf")}
          </Button>
        </div>
      </div>

      {!pdfDoc ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) void handleFileUpload(file);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`flex min-h-[280px] flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-colors cursor-pointer ${
                isDragging
                  ? "border-[var(--accent)] bg-[var(--accent-soft)]/50"
                  : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)]/50"
              }`}
            >
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
                <FileText className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-[var(--fg)]">
                {loadingPdf ? t("loadingPdf") : t("dropHint")}
              </p>
              <p className="mt-1 text-xs text-[var(--fg-muted)]">{t("dropSubhint")}</p>
              {pdfError ? (
                <p className="mt-3 text-xs font-medium text-[var(--danger)]">{pdfError}</p>
              ) : null}
            </div>
          </div>

          <Card className="p-4 space-y-3 h-fit">
            <h2 className="text-sm font-semibold text-[var(--fg)]">{t("recentPdfs")}</h2>
            {savedFiles.length === 0 ? (
              <p className="text-xs text-[var(--fg-muted)] py-4">{t("noPdfs")}</p>
            ) : (
              <div className="space-y-1.5">
                {savedFiles.map((file) => (
                  <div
                    key={file.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg)] p-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => openStoredPdf(file)}
                      className="flex items-center gap-2 min-w-0 text-start flex-1 cursor-pointer"
                    >
                      <FileText className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-[var(--fg)]">
                          {file.name}
                        </p>
                        <p className="text-[10px] text-[var(--fg-muted)]">
                          {Math.max(1, Math.round(file.size / 1024))} KB
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveFile(file)}
                      className="rounded p-1 text-[var(--fg-muted)] hover:text-[var(--danger)] cursor-pointer"
                      aria-label={t("deletePdf")}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 items-start">
          {/* Viewer area */}
          <div className="lg:col-span-3 space-y-3">
            {/* Toolbar */}
            <Card className="p-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Button
                  variant="secondary"
                  size="icon"
                  disabled={pageNumber <= 1}
                  onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                  aria-label={t("prevPage")}
                >
                  <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
                </Button>
                <span className="px-2 text-xs font-medium text-[var(--fg-secondary)] tabular-nums">
                  {t("pageOf", { current: pageNumber, total: numPages })}
                </span>
                <Button
                  variant="secondary"
                  size="icon"
                  disabled={pageNumber >= numPages}
                  onClick={() => setPageNumber((p) => Math.min(numPages, p + 1))}
                  aria-label={t("nextPage")}
                >
                  <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                </Button>
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setScale((s) => Math.max(0.75, +(s - 0.15).toFixed(2)))}
                  aria-label={t("zoomOut")}
                >
                  <ZoomOut className="h-4 w-4" />
                </Button>
                <span className="text-xs text-[var(--fg-muted)] w-11 text-center tabular-nums">
                  {Math.round(scale * 100)}%
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setScale((s) => Math.min(2.2, +(s + 0.15).toFixed(2)))}
                  aria-label={t("zoomIn")}
                >
                  <ZoomIn className="h-4 w-4" />
                </Button>
              </div>

              <form onSubmit={handleSearch} className="flex items-center gap-1.5 flex-1 sm:flex-initial">
                <div className="relative flex-1 sm:w-48">
                  <Search className="pointer-events-none absolute start-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--fg-muted)]" />
                  <Input
                    className="h-8 ps-8 text-xs"
                    placeholder={t("searchInPdf")}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <Button type="submit" size="sm" variant="secondary" disabled={searching}>
                  {tCommon("search").replace("...", "")}
                </Button>
              </form>
            </Card>

            {!hasTextLayer ? (
              <div className="rounded-lg border border-[var(--warning)]/30 bg-[var(--warning-soft)] px-3.5 py-2 text-xs text-[var(--fg-secondary)]">
                {t("noTextLayer")}
              </div>
            ) : null}

            {/* PDF Canvas + selectable text layer */}
            <div
              className="overflow-auto rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-4 flex justify-center min-h-[420px]"
              onMouseUp={handleTextSelection}
              onTouchEnd={handleTextSelection}
            >
              <div className="pdf-page-container">
                <canvas ref={canvasRef} />
                <div ref={textLayerRef} className="pdf-text-layer" />
              </div>
            </div>
          </div>

          {/* Right capture sidebar */}
          <div className="space-y-3 lg:sticky lg:top-6">
            {/* Capture selected text */}
            <Card className="p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
                  {t("selectedWord")}
                </h2>
                <Badge>
                  {tCommon("page")} {pageNumber}
                </Badge>
              </div>

              {selectedText ? (
                <div className="space-y-2.5">
                  <div className="ltr-text rounded-lg border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-3 py-2 text-sm font-semibold text-[var(--accent)]">
                    {selectedText}
                  </div>
                  <Button className="w-full" onClick={() => captureWord(selectedText)}>
                    <Plus className="h-4 w-4" />
                    {t("saveSelected")}
                  </Button>
                </div>
              ) : (
                <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                  {t("selectHint")}
                </p>
              )}

              <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
                <p className="text-[11px] font-medium text-[var(--fg-muted)]">
                  {t("manualCapture")}
                </p>
                <div className="flex gap-1.5">
                  <Input
                    className="ltr-text h-9 text-xs"
                    placeholder="word..."
                    value={manualTerm}
                    onChange={(e) => setManualTerm(e.target.value)}
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={!manualTerm.trim()}
                    onClick={() => captureWord(manualTerm)}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </Card>

            {/* Search hits */}
            {searchHits.length > 0 ? (
              <Card className="p-3.5 space-y-2 max-h-56 overflow-y-auto">
                <p className="text-[11px] font-semibold text-[var(--fg-muted)]">
                  {t("searchMatches", { count: searchHits.length })}
                </p>
                {searchHits.map((hit, idx) => (
                  <button
                    key={`${hit.pageNumber}-${idx}`}
                    type="button"
                    onClick={() => setPageNumber(hit.pageNumber)}
                    className={`w-full rounded-lg border p-2 text-start text-[11px] transition-colors cursor-pointer ${
                      hit.pageNumber === pageNumber
                        ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                        : "border-[var(--border-subtle)] hover:bg-[var(--surface-muted)]"
                    }`}
                  >
                    <span className="font-semibold text-[var(--accent)]">
                      {tCommon("page")} {hit.pageNumber}
                    </span>
                    <p className="ltr-text mt-0.5 text-[var(--fg-secondary)] line-clamp-2">
                      {hit.snippet}
                    </p>
                  </button>
                ))}
              </Card>
            ) : null}

            {/* Saved words from this PDF */}
            <Card className="p-4 space-y-2.5">
              <h2 className="text-xs font-semibold text-[var(--fg)]">
                {t("savedWordsOnPage")} ({wordsFromThisSource.length})
              </h2>
              {wordsFromThisSource.length === 0 ? (
                <EmptyState
                  icon={<FileText className="h-4 w-4" />}
                  title={tCommon("none")}
                  className="py-5 px-3"
                />
              ) : (
                <div className="space-y-1.5 max-h-60 overflow-y-auto">
                  {wordsFromThisSource.map((w) => (
                    <Link
                      key={w.id}
                      href={`/words/${w.id}`}
                      className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-[var(--surface-muted)] transition-colors"
                    >
                      <span className="ltr-text text-xs font-medium truncate">
                        {w.term}
                      </span>
                      <StatusBadge status={w.learningStatus} />
                    </Link>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
