import type { Source, WordWithRelations } from "@lexora/types";

/**
 * Generates a collision-resistant, URL-safe ID without relying on DOM/Node-only APIs.
 * Uses globalThis.crypto.randomUUID when available, with a pure-JS RFC4122-like fallback
 * for older React Native environments.
 */
export function createId(prefix?: string): string {
  const globalCrypto =
    typeof globalThis !== "undefined" && "crypto" in globalThis
      ? (globalThis as { crypto?: { randomUUID?: () => string } }).crypto
      : undefined;

  const core =
    globalCrypto && typeof globalCrypto.randomUUID === "function"
      ? globalCrypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}-${Math.random().toString(36).slice(2, 10)}`;

  return prefix ? `${prefix}_${core}` : core;
}

export function nowIso(): string {
  return new Date().toISOString();
}

/**
 * Normalizes a word or phrase for duplicate detection while preserving the original spelling
 * and capitalization on the entity itself.
 */
export function normalizeTerm(term: string): string {
  return term
    .trim()
    .replace(/\s+/g, " ")
    .replace(/^[\u201C\u201D\u2018\u2019"'`([<{]+|[\u201C\u201D\u2018\u2019"'`)\]}>.,;:!?]+$/g, "")
    .trim()
    .toLowerCase();
}

/**
 * Normalizes tags into a deduplicated, trimmed list.
 */
export function normalizeTags(tags?: string[]): string[] {
  if (!tags || tags.length === 0) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of tags) {
    const cleaned = raw.trim().replace(/^#+/, "").replace(/\s+/g, " ");
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
  }
  return result;
}

/**
 * Parses a comma-separated tag input string into normalized tags.
 */
export function parseTagsInput(input: string): string[] {
  if (!input.trim()) return [];
  return normalizeTags(input.split(","));
}

/**
 * Extracts the surrounding sentence containing a selected term inside a larger block of text.
 * Useful in both the Web PDF Reader / Tiptap Editor and future Mobile readers.
 */
export function extractSentenceAroundSelection(
  fullText: string,
  selectedText: string,
  selectionStart?: number,
): string {
  const cleanText = fullText.replace(/\s+/g, " ").trim();
  const cleanSelected = selectedText.replace(/\s+/g, " ").trim();
  if (!cleanText) return cleanSelected;
  if (!cleanSelected) return "";

  let index = -1;
  if (
    typeof selectionStart === "number" &&
    selectionStart >= 0 &&
    selectionStart < fullText.length
  ) {
    const approx = fullText
      .slice(0, selectionStart)
      .replace(/\s+/g, " ")
      .trimStart().length;
    index = cleanText.toLowerCase().indexOf(cleanSelected.toLowerCase(), Math.max(0, approx - 20));
  }
  if (index === -1) {
    index = cleanText.toLowerCase().indexOf(cleanSelected.toLowerCase());
  }
  if (index === -1) {
    return cleanSelected;
  }

  let start = index;
  while (start > 0) {
    const ch = cleanText[start - 1];
    if (ch === "." || ch === "!" || ch === "?" || ch === "\n") {
      break;
    }
    start--;
  }

  let end = index + cleanSelected.length;
  while (end < cleanText.length) {
    const ch = cleanText[end];
    if (ch === "." || ch === "!" || ch === "?" || ch === "\n") {
      end++;
      break;
    }
    end++;
  }

  const sentence = cleanText.slice(start, end).trim();
  return sentence.length > 500 ? `${sentence.slice(0, 497)}...` : sentence;
}

/**
 * Strips HTML tags to produce plain text (platform-independent, no DOMParser).
 */
export function stripHtml(html: string): string {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<\/(p|div|li|h[1-6]|br)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function escapeCsvCell(value: string | number | undefined): string {
  const str = value === undefined || value === null ? "" : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Serializes vocabulary entries to CSV suitable for spreadsheets, Anki import, etc.
 */
export function wordsToCsv(
  words: WordWithRelations[],
  collectionTitleById: Map<string, string>,
  sourceById: Map<string, Source>,
): string {
  const headers = [
    "Term",
    "Translation",
    "Definition",
    "Pronunciation",
    "Status",
    "Example Sentence",
    "Original Context",
    "Sources",
    "Collections",
    "Tags",
    "Personal Notes",
    "Created At",
    "Updated At",
  ];

  const rows = words.map((word) => {
    const collections = word.collectionIds
      .map((id) => collectionTitleById.get(id))
      .filter((t): t is string => Boolean(t))
      .join(" | ");

    const sourceNames = word.sources
      .map((ws) => {
        const src = ws.source ?? sourceById.get(ws.sourceId);
        if (!src) return "";
        return ws.pageNumber ? `${src.title} (p. ${ws.pageNumber})` : src.title;
      })
      .filter(Boolean)
      .join(" | ");

    const contexts = word.sources
      .map((ws) => ws.originalSentence)
      .filter((s): s is string => Boolean(s))
      .join(" | ");

    return [
      word.term,
      word.translation,
      word.definition,
      word.pronunciation,
      word.learningStatus,
      word.exampleSentence,
      contexts,
      sourceNames,
      collections,
      word.tags.join(", "),
      word.personalNotes,
      word.createdAt,
      word.updatedAt,
    ]
      .map(escapeCsvCell)
      .join(",");
  });

  // Include UTF-8 BOM so Excel renders Persian text cleanly.
  return "\uFEFF" + [headers.map(escapeCsvCell).join(","), ...rows].join("\r\n");
}

/**
 * Serializes vocabulary entries to a tab-separated file compatible with Anki import.
 * Columns: Front (term + pronunciation), Back (translation, definition, example, context), Tags.
 */
export function wordsToAnkiTsv(
  words: WordWithRelations[],
  sourceById: Map<string, Source>,
): string {
  const sanitizeField = (text: string) =>
    text.replace(/\t/g, " ").replace(/\r?\n/g, "<br>").trim();

  const escapeHtmlInline = (text: string) =>
    text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const lines: string[] = [
    "#separator:tab",
    "#html:true",
    "#tags column:3",
  ];

  for (const word of words) {
    const frontParts = [`<b>${escapeHtmlInline(word.term)}</b>`];
    if (word.pronunciation) {
      frontParts.push(
        `<div style="color:#666;font-size:0.9em">${escapeHtmlInline(word.pronunciation)}</div>`,
      );
    }

    const backParts: string[] = [];
    if (word.translation) {
      backParts.push(
        `<div dir="rtl" style="font-size:1.15em;font-weight:600;margin-bottom:6px">${escapeHtmlInline(word.translation)}</div>`,
      );
    }
    if (word.definition) {
      backParts.push(`<div>${escapeHtmlInline(word.definition)}</div>`);
    }
    if (word.exampleSentence) {
      backParts.push(
        `<div style="margin-top:6px;font-style:italic;color:#444">“${escapeHtmlInline(word.exampleSentence)}”</div>`,
      );
    }

    const primarySource = word.sources[0];
    if (primarySource?.originalSentence) {
      const src = primarySource.source ?? sourceById.get(primarySource.sourceId);
      const srcLabel = src
        ? primarySource.pageNumber
          ? `${src.title} (p. ${primarySource.pageNumber})`
          : src.title
        : "";
      backParts.push(
        `<div style="margin-top:8px;padding:6px 8px;border-left:2px solid #4F46E5;color:#555;font-size:0.9em">${escapeHtmlInline(primarySource.originalSentence)}${
          srcLabel ? `<br><small>— ${escapeHtmlInline(srcLabel)}</small>` : ""
        }</div>`,
      );
    }

    if (word.personalNotes) {
      backParts.push(
        `<div style="margin-top:6px;font-size:0.85em;color:#666">${escapeHtmlInline(word.personalNotes)}</div>`,
      );
    }

    const ankiTags = word.tags
      .map((tag) => tag.replace(/\s+/g, "_"))
      .join(" ");

    lines.push(
      [
        sanitizeField(frontParts.join("")),
        sanitizeField(backParts.join("")),
        sanitizeField(ankiTags),
      ].join("\t"),
    );
  }

  return "\uFEFF" + lines.join("\n");
}

/**
 * Returns YYYY-MM-DD key in local calendar time.
 */
export function toDateKey(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatShortDate(iso: string, locale: "en" | "fa" = "en"): string {
  try {
    return new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : "en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function formatRelativeDate(iso: string, locale: "en" | "fa" = "en"): string {
  const now = Date.now();
  const target = new Date(iso).getTime();
  const diffSec = Math.round((target - now) / 1000);
  const absSec = Math.abs(diffSec);

  try {
    const rtf = new Intl.RelativeTimeFormat(locale === "fa" ? "fa-IR" : "en-US", {
      numeric: "auto",
    });
    if (absSec < 60) return rtf.format(diffSec, "second");
    const diffMin = Math.round(diffSec / 60);
    if (Math.abs(diffMin) < 60) return rtf.format(diffMin, "minute");
    const diffHour = Math.round(diffMin / 60);
    if (Math.abs(diffHour) < 24) return rtf.format(diffHour, "hour");
    const diffDay = Math.round(diffHour / 24);
    if (Math.abs(diffDay) < 30) return rtf.format(diffDay, "day");
    return formatShortDate(iso, locale);
  } catch {
    return iso.slice(0, 10);
  }
}
