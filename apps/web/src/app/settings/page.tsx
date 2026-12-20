"use client";

import React, { useRef, useState } from "react";
import { useTheme } from "next-themes";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import {
  Download,
  FileJson,
  FileSpreadsheet,
  Languages,
  Layers,
  Monitor,
  Moon,
  Printer,
  Sun,
  Target,
  Trash2,
  Upload,
} from "lucide-react";
import { DEFAULT_DAILY_TARGET } from "@lexora/core";
import { wordsToPrintableHtml } from "@lexora/utils";
import { useLexoraStore } from "@/store/use-lexora-store";
import { Button, Card, Select } from "@/components/ui/primitives";
import { cn, downloadTextFile } from "@/lib/utils";

export default function SettingsPage() {
  const t = useTranslations("settings");
  const tReview = useTranslations("review");
  const tCommon = useTranslations("common");
  const { theme, setTheme } = useTheme();

  const locale = useLexoraStore((s) => s.locale);
  const setLocale = useLexoraStore((s) => s.setLocale);
  const dailyTarget = useLexoraStore(
    (s) => s.snapshot.learningGoals?.dailyTarget ?? DEFAULT_DAILY_TARGET,
  );
  const updateDailyGoal = useLexoraStore((s) => s.updateDailyGoal);
  const exportWordsCsv = useLexoraStore((s) => s.exportWordsCsv);
  const exportWordsAnkiTsv = useLexoraStore((s) => s.exportWordsAnkiTsv);
  const exportJsonBackup = useLexoraStore((s) => s.exportJsonBackup);
  const snapshot = useLexoraStore((s) => s.snapshot);
  const importJsonBackup = useLexoraStore((s) => s.importJsonBackup);
  const clearAllData = useLexoraStore((s) => s.clearAllData);
  const pushToast = useLexoraStore((s) => s.pushToast);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importMode, setImportMode] = useState<"merge" | "replace">("merge");

  const handleExportCsv = async () => {
    const csv = await exportWordsCsv();
    const stamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(csv, `lexora-vocabulary-${stamp}.csv`, "text/csv;charset=utf-8");
    pushToast(t("exportCsv"), "success");
  };

  const handleExportAnki = async () => {
    const tsv = await exportWordsAnkiTsv();
    const stamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(
      tsv,
      `lexora-anki-deck-${stamp}.txt`,
      "text/tab-separated-values;charset=utf-8",
    );
    pushToast(t("exportAnki"), "success");
  };

  const handleExportPrintablePdf = () => {
    const srcMap = new Map(snapshot.sources.map((s) => [s.id, s]));
    const html = wordsToPrintableHtml(snapshot.words, srcMap, {
      title: "LEXORA Vocabulary Sheet",
    });
    const win = window.open("", "_blank", "noopener,noreferrer");
    if (!win) {
      downloadTextFile(html, "lexora-study-sheet.html", "text/html;charset=utf-8");
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
  };

  const handleExportJson = async () => {
    const json = await exportJsonBackup();
    const stamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(json, `lexora-backup-${stamp}.json`, "application/json;charset=utf-8");
    pushToast(t("exportJson"), "success");
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      await importJsonBackup(parsed, importMode);
      pushToast(t("importSuccess"), "success");
    } catch {
      pushToast(t("importError"), "error");
    }
  };

  const handleClearAll = async () => {
    const confirmation = window.prompt(t("clearConfirm"));
    if (confirmation !== "DELETE") return;
    await clearAllData();
    pushToast(t("cleared"), "success");
  };

  const themeOptions = [
    { id: "light", label: t("themeLight"), icon: Sun },
    { id: "dark", label: t("themeDark"), icon: Moon },
    { id: "system", label: t("themeSystem"), icon: Monitor },
  ] as const;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6 max-w-3xl"
    >
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--fg)]">
          {t("title")}
        </h1>
        <p className="mt-1 text-sm text-[var(--fg-muted)]">{t("subtitle")}</p>
      </div>

      {/* Appearance */}
      <Card className="p-5 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-[var(--fg)]">{t("appearance")}</h2>
          <p className="mt-0.5 text-xs text-[var(--fg-muted)]">{t("themeDesc")}</p>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {themeOptions.map((opt) => {
            const Icon = opt.icon;
            const active = theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTheme(opt.id)}
                className={cn(
                  "flex flex-col items-center justify-center gap-2 rounded-xl border p-3.5 text-xs font-medium transition-all cursor-pointer",
                  active
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-secondary)] hover:bg-[var(--surface-muted)]",
                )}
              >
                <Icon className="h-4 w-4" />
                {opt.label}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Language */}
      <Card className="p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
            <Languages className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[var(--fg)]">{t("language")}</h2>
            <p className="mt-0.5 text-xs text-[var(--fg-muted)]">{t("languageDesc")}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setLocale("en")}
            className={cn(
              "rounded-xl border px-4 py-3 text-start transition-all cursor-pointer",
              locale === "en"
                ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                : "border-[var(--border)] bg-[var(--bg)] hover:bg-[var(--surface-muted)]",
            )}
          >
            <p className="ltr-text text-sm font-semibold text-[var(--fg)]">English</p>
            <p className="ltr-text text-[11px] text-[var(--fg-muted)]">Left-to-right (LTR)</p>
          </button>

          <button
            type="button"
            onClick={() => setLocale("fa")}
            className={cn(
              "rounded-xl border px-4 py-3 text-start transition-all cursor-pointer",
              locale === "fa"
                ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                : "border-[var(--border)] bg-[var(--bg)] hover:bg-[var(--surface-muted)]",
            )}
          >
            <p className="rtl-text text-sm font-semibold text-[var(--fg)]">فارسی</p>
            <p className="rtl-text text-[11px] text-[var(--fg-muted)]">راست‌به‌چپ (RTL)</p>
          </button>
        </div>
      </Card>

      {/* Daily Review Goal */}
      <Card className="p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--success-soft)] text-[var(--success)]">
            <Target className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[var(--fg)]">
              {tReview("dailyTargetLabel")}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
              {tReview("dailyTargetDesc")}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {[5, 10, 15, 20, 30, 50].map((target) => {
            const active = dailyTarget === target;
            return (
              <button
                key={target}
                type="button"
                onClick={async () => {
                  await updateDailyGoal(target);
                  pushToast(tCommon("savedSuccessfully"), "success");
                }}
                className={cn(
                  "rounded-xl border py-2.5 text-sm font-semibold tabular-nums transition-all cursor-pointer",
                  active
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-secondary)] hover:bg-[var(--surface-muted)]",
                )}
              >
                {target}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Data & portability */}
      <Card className="p-5 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-[var(--fg)]">{t("dataSection")}</h2>
          <p className="mt-0.5 text-xs text-[var(--fg-muted)]">{t("dataDesc")}</p>
        </div>

        <div className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4">
            <div className="flex items-start gap-3">
              <FileSpreadsheet className="h-4 w-4 mt-0.5 shrink-0 text-[var(--success)]" />
              <div>
                <p className="text-xs font-semibold text-[var(--fg)]">{t("exportCsv")}</p>
                <p className="text-[11px] text-[var(--fg-muted)]">{t("exportCsvDesc")}</p>
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={handleExportCsv}>
              <Download className="h-3.5 w-3.5" />
              CSV
            </Button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4">
            <div className="flex items-start gap-3">
              <Layers className="h-4 w-4 mt-0.5 shrink-0 text-[var(--warning)]" />
              <div>
                <p className="text-xs font-semibold text-[var(--fg)]">{t("exportAnki")}</p>
                <p className="text-[11px] text-[var(--fg-muted)]">{t("exportAnkiDesc")}</p>
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={handleExportAnki}>
              <Download className="h-3.5 w-3.5" />
              Anki
            </Button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4">
            <div className="flex items-start gap-3">
              <Printer className="h-4 w-4 mt-0.5 shrink-0 text-[var(--accent)]" />
              <div>
                <p className="text-xs font-semibold text-[var(--fg)]">{t("exportPdf")}</p>
                <p className="text-[11px] text-[var(--fg-muted)]">{t("exportPdfDesc")}</p>
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={handleExportPrintablePdf}>
              <Printer className="h-3.5 w-3.5" />
              PDF
            </Button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4">
            <div className="flex items-start gap-3">
              <FileJson className="h-4 w-4 mt-0.5 shrink-0 text-[var(--accent)]" />
              <div>
                <p className="text-xs font-semibold text-[var(--fg)]">{t("exportJson")}</p>
                <p className="text-[11px] text-[var(--fg-muted)]">{t("exportJsonDesc")}</p>
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={handleExportJson}>
              <Download className="h-3.5 w-3.5" />
              JSON
            </Button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4">
            <div className="flex items-start gap-3">
              <Upload className="h-4 w-4 mt-0.5 shrink-0 text-[var(--info)]" />
              <div>
                <p className="text-xs font-semibold text-[var(--fg)]">{t("importJson")}</p>
                <p className="text-[11px] text-[var(--fg-muted)]">{t("importJsonDesc")}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Select
                className="h-8 text-xs w-auto"
                value={importMode}
                onChange={(e) => setImportMode(e.target.value as "merge" | "replace")}
              >
                <option value="merge">{t("importModeMerge")}</option>
                <option value="replace">{t("importModeReplace")}</option>
              </Select>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  void handleImportFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              <Button
                variant="secondary"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-3.5 w-3.5" />
                Import
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* Danger zone */}
      <Card className="p-5 border-[var(--danger)]/25">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[var(--danger)]">{t("clearAll")}</h2>
            <p className="mt-0.5 text-xs text-[var(--fg-muted)]">{t("clearAllDesc")}</p>
          </div>
          <Button variant="danger" size="sm" onClick={handleClearAll}>
            <Trash2 className="h-3.5 w-3.5" />
            {t("clearAll")}
          </Button>
        </div>
      </Card>

      {/* About */}
      <Card className="p-5 space-y-2">
        <h2 className="text-sm font-semibold text-[var(--fg)]">{t("aboutTitle")}</h2>
        <p className="text-xs text-[var(--fg-muted)] leading-relaxed">{t("aboutDesc")}</p>
        <div className="flex flex-wrap gap-4 pt-2 text-[11px] text-[var(--fg-secondary)]">
          <span>
            {t("version")}: <strong>0.1.0</strong>
          </span>
          <span>
            {t("storage")}: <strong>{t("storageValue")}</strong>
          </span>
        </div>
      </Card>
    </motion.div>
  );
}
