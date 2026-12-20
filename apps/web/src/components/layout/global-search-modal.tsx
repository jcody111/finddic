"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { BookMarked, FilePenLine, FolderOpen, Search, X } from "lucide-react";
import { LexoraService } from "@lexora/core";
import { useLexoraStore } from "@/store/use-lexora-store";
import { Modal } from "@/components/ui/primitives";
import { SourceIcon } from "@/components/ui/source-icon";
import { StatusBadge } from "@/components/ui/status-badge";

export function GlobalSearchModal() {
  const router = useRouter();
  const t = useTranslations("search");
  const tCommon = useTranslations("common");
  const tSource = useTranslations("sourceTypes");

  const open = useLexoraStore((s) => s.searchOpen);
  const setOpen = useLexoraStore((s) => s.setSearchOpen);
  const snapshot = useLexoraStore((s) => s.snapshot);

  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, setOpen]);

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const results = useMemo(
    () => LexoraService.searchAll(snapshot, query),
    [snapshot, query],
  );

  const hasResults =
    results.words.length > 0 ||
    results.collections.length > 0 ||
    results.sources.length > 0 ||
    results.documents.length > 0;

  const navigate = (path: string) => {
    setOpen(false);
    router.push(path);
  };

  return (
    <Modal open={open} onClose={() => setOpen(false)} maxWidth="max-w-xl">
      <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
        <Search className="h-4 w-4 text-[var(--fg-muted)] shrink-0" />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("placeholder")}
          className="flex-1 bg-transparent text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)] focus:outline-none"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <kbd className="hidden sm:inline-flex items-center rounded border border-[var(--border)] bg-[var(--surface-muted)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--fg-muted)]">
            ESC
          </kbd>
        )}
      </div>

      <div className="max-h-[60vh] overflow-y-auto p-2">
        {!query.trim() ? (
          <div className="px-4 py-10 text-center text-xs text-[var(--fg-muted)]">
            {t("hint")}
          </div>
        ) : !hasResults ? (
          <div className="px-4 py-10 text-center text-xs text-[var(--fg-muted)]">
            {tCommon("noResults")}
          </div>
        ) : (
          <div className="space-y-3 p-1">
            {results.words.length > 0 ? (
              <div>
                <p className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
                  {t("words")}
                </p>
                <div className="space-y-0.5">
                  {results.words.map((word) => (
                    <button
                      key={word.id}
                      type="button"
                      onClick={() => navigate(`/words/${word.id}`)}
                      className="flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-start hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <BookMarked className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                        <div className="min-w-0">
                          <p className="ltr-text truncate text-sm font-medium text-[var(--fg)]">
                            {word.term}
                          </p>
                          {word.translation ? (
                            <p className="truncate text-xs text-[var(--fg-muted)]">
                              {word.translation}
                            </p>
                          ) : null}
                        </div>
                      </div>
                      <StatusBadge status={word.learningStatus} />
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {results.collections.length > 0 ? (
              <div>
                <p className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
                  {t("collections")}
                </p>
                <div className="space-y-0.5">
                  {results.collections.map((col) => (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => navigate(`/collections/${col.id}`)}
                      className="flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-start hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FolderOpen
                          className="h-4 w-4 shrink-0"
                          style={{ color: col.color ?? "var(--accent)" }}
                        />
                        <span className="truncate text-sm font-medium text-[var(--fg)]">
                          {col.title}
                        </span>
                      </div>
                      <span className="text-xs text-[var(--fg-muted)]">
                        {tCommon("wordsCount", { count: col.wordCount })}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {results.sources.length > 0 ? (
              <div>
                <p className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
                  {t("sources")}
                </p>
                <div className="space-y-0.5">
                  {results.sources.map((src) => (
                    <button
                      key={src.id}
                      type="button"
                      onClick={() => navigate(`/vocabulary?source=${src.id}`)}
                      className="flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-start hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <SourceIcon
                          type={src.type}
                          className="h-4 w-4 shrink-0 text-[var(--fg-secondary)]"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[var(--fg)]">
                            {src.title}
                          </p>
                          <p className="text-[11px] text-[var(--fg-muted)]">
                            {tSource(src.type)}
                            {src.author ? ` · ${src.author}` : ""}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs text-[var(--fg-muted)]">
                        {src.wordCount}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {results.documents.length > 0 ? (
              <div>
                <p className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
                  {t("documents")}
                </p>
                <div className="space-y-0.5">
                  {results.documents.map((doc) => (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => navigate(`/editor?doc=${doc.id}`)}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                    >
                      <FilePenLine className="h-4 w-4 shrink-0 text-[var(--fg-secondary)]" />
                      <span className="truncate text-sm font-medium text-[var(--fg)]">
                        {doc.title}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </Modal>
  );
}
