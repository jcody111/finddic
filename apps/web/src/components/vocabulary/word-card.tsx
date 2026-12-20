"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Quote } from "lucide-react";
import type { CollectionWithStats, WordWithRelations } from "@lexora/types";
import { formatRelativeDate } from "@lexora/utils";
import { useLexoraStore } from "@/store/use-lexora-store";
import { StatusBadge } from "@/components/ui/status-badge";
import { SourceIcon } from "@/components/ui/source-icon";

export function WordCard({
  word,
  collectionMap,
}: {
  word: WordWithRelations;
  collectionMap: Map<string, CollectionWithStats>;
}) {
  const locale = useLexoraStore((s) => s.locale);
  const tCommon = useTranslations("common");
  const primarySource = word.sources[0];

  return (
    <Link
      href={`/words/${word.id}`}
      className="group block rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 transition-all duration-150 hover:border-[var(--accent)]/40 hover:bg-[var(--surface-hover)]/40"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="ltr-text text-base font-semibold text-[var(--fg)] group-hover:text-[var(--accent)] transition-colors">
              {word.term}
            </h3>
            {word.pronunciation ? (
              <span className="ltr-text text-xs text-[var(--fg-muted)]">
                {word.pronunciation}
              </span>
            ) : null}
          </div>
          {word.translation ? (
            <p className="rtl-text mt-1 text-sm font-medium text-[var(--fg-secondary)]">
              {word.translation}
            </p>
          ) : word.definition ? (
            <p className="ltr-text mt-1 text-xs text-[var(--fg-secondary)] line-clamp-2">
              {word.definition}
            </p>
          ) : null}
        </div>
        <StatusBadge status={word.learningStatus} />
      </div>

      {primarySource?.originalSentence ? (
        <div className="mt-3 flex items-start gap-2 rounded-lg bg-[var(--surface-muted)]/70 px-3 py-2">
          <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--fg-muted)]" />
          <p className="ltr-text text-xs italic text-[var(--fg-secondary)] line-clamp-2">
            {primarySource.originalSentence}
          </p>
        </div>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--fg-muted)]">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          {primarySource?.source ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-[var(--surface-muted)] px-1.5 py-0.5 text-[var(--fg-secondary)]">
              <SourceIcon type={primarySource.source.type} className="h-3 w-3" />
              <span className="truncate max-w-[140px]">{primarySource.source.title}</span>
              {primarySource.pageNumber ? (
                <span>
                  · {tCommon("page")} {primarySource.pageNumber}
                </span>
              ) : null}
            </span>
          ) : null}

          {word.collectionIds.slice(0, 2).map((cid) => {
            const col = collectionMap.get(cid);
            if (!col) return null;
            return (
              <span
                key={cid}
                className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] px-1.5 py-0.5"
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: col.color ?? "#4F46E5" }}
                />
                <span className="truncate max-w-[100px]">{col.title}</span>
              </span>
            );
          })}
        </div>

        <span className="shrink-0">{formatRelativeDate(word.createdAt, locale)}</span>
      </div>
    </Link>
  );
}
