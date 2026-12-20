"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import type { CollectionWithStats } from "@lexora/types";
import { formatRelativeDate } from "@lexora/utils";
import { useLexoraStore } from "@/store/use-lexora-store";
import { SourceIcon } from "@/components/ui/source-icon";

export function CollectionCard({ collection }: { collection: CollectionWithStats }) {
  const locale = useLexoraStore((s) => s.locale);
  const t = useTranslations("collections");
  const tCommon = useTranslations("common");
  const tSource = useTranslations("sourceTypes");
  const accent = collection.color ?? "#4F46E5";
  const progress =
    collection.wordCount > 0
      ? Math.round((collection.knownCount / collection.wordCount) * 100)
      : 0;

  return (
    <Link
      href={`/collections/${collection.id}`}
      className="group flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 transition-all duration-150 hover:border-[var(--accent)]/40 hover:bg-[var(--surface-hover)]/40"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
            style={{ backgroundColor: `${accent}1A`, color: accent }}
          >
            <SourceIcon type={collection.sourceType} className="h-[18px] w-[18px]" />
          </div>
          <span className="rounded-md bg-[var(--surface-muted)] px-2 py-0.5 text-[11px] font-medium text-[var(--fg-secondary)]">
            {tSource(collection.sourceType)}
          </span>
        </div>

        <h3 className="mt-3 text-sm font-semibold text-[var(--fg)] group-hover:text-[var(--accent)] transition-colors line-clamp-1">
          {collection.title}
        </h3>
        {collection.description ? (
          <p className="mt-1 text-xs text-[var(--fg-muted)] line-clamp-2 leading-relaxed">
            {collection.description}
          </p>
        ) : null}
      </div>

      <div className="mt-4 space-y-2">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${progress}%`, backgroundColor: accent }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] text-[var(--fg-muted)]">
          <span className="font-medium text-[var(--fg-secondary)]">
            {collection.wordCount === 1
              ? tCommon("wordCountOne")
              : tCommon("wordsCount", { count: collection.wordCount })}
          </span>
          <span>
            {collection.wordCount > 0
              ? t("progress", {
                  known: collection.knownCount,
                  total: collection.wordCount,
                })
              : formatRelativeDate(collection.updatedAt, locale)}
          </span>
        </div>
      </div>
    </Link>
  );
}
