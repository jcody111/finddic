"use client";

import { useTranslations } from "next-intl";
import type { LearningStatus } from "@lexora/types";
import { cn } from "@/lib/utils";

export function StatusBadge({
  status,
  className,
}: {
  status: LearningStatus;
  className?: string;
}) {
  const t = useTranslations("status");

  const styles: Record<LearningStatus, string> = {
    new: "bg-[var(--info-soft)] text-[var(--info)] border-[var(--info)]/15",
    learning: "bg-[var(--warning-soft)] text-[var(--warning)] border-[var(--warning)]/15",
    known: "bg-[var(--success-soft)] text-[var(--success)] border-[var(--success)]/15",
  };

  const dotColors: Record<LearningStatus, string> = {
    new: "bg-[var(--info)]",
    learning: "bg-[var(--warning)]",
    known: "bg-[var(--success)]",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
        styles[status],
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", dotColors[status])} />
      {t(status)}
    </span>
  );
}
