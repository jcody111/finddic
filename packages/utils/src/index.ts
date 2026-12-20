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
 * Builds a clean, print-ready HTML study sheet suitable for browser "Print -> Save as PDF".
 */
export function wordsToPrintableHtml(
  words: WordWithRelations[],
  sourceById: Map<string, Source>,
  options?: { title?: string; subtitle?: string },
): string {
  const esc = (str: string) =>
    str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const title = esc(options?.title ?? "LEXORA Vocabulary Sheet");
  const subtitle = esc(
    options?.subtitle ?? `${words.length} entries · Exported ${new Date().toISOString().slice(0, 10)}`,
  );

  const cards = words
    .map((word) => {
      const primarySource = word.sources[0];
      const src = primarySource
        ? primarySource.source ?? sourceById.get(primarySource.sourceId)
        : undefined;
      const srcLabel = src
        ? primarySource?.pageNumber
          ? `${src.title} (p. ${primarySource.pageNumber})`
          : src.title
        : "";

      return `
      <article class="card">
        <div class="head">
          <div>
            <span class="term">${esc(word.term)}</span>
            ${word.pronunciation ? `<span class="pron">${esc(word.pronunciation)}</span>` : ""}
          </div>
          <span class="status status-${word.learningStatus}">${esc(word.learningStatus)}</span>
        </div>
        ${word.translation ? `<div class="translation">${esc(word.translation)}</div>` : ""}
        ${word.definition ? `<p class="def">${esc(word.definition)}</p>` : ""}
        ${word.exampleSentence ? `<p class="example">“${esc(word.exampleSentence)}”</p>` : ""}
        ${
          primarySource?.originalSentence
            ? `<blockquote class="context">${esc(primarySource.originalSentence)}${
                srcLabel ? `<span class="src">— ${esc(srcLabel)}</span>` : ""
              }</blockquote>`
            : ""
        }
        ${word.tags.length > 0 ? `<div class="tags">${word.tags.map((t) => `#${esc(t)}`).join(" ")}</div>` : ""}
      </article>`;
    })
    .join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Vazirmatn", sans-serif;
      color: #111827;
      margin: 0;
      padding: 28px;
      background: #ffffff;
    }
    header {
      border-bottom: 2px solid #4F46E5;
      padding-bottom: 12px;
      margin-bottom: 20px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }
    h1 { margin: 0; font-size: 22px; color: #111827; letter-spacing: -0.02em; }
    .subtitle { font-size: 12px; color: #6B7280; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .card {
      border: 1px solid #E5E7EB;
      border-radius: 10px;
      padding: 12px 14px;
      break-inside: avoid;
    }
    .head { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
    .term { font-size: 16px; font-weight: 700; color: #111827; }
    .pron { font-size: 11px; color: #6B7280; margin-left: 6px; }
    .status {
      font-size: 10px;
      font-weight: 600;
      text-transform: uppercase;
      padding: 2px 7px;
      border-radius: 999px;
      background: #F3F4F6;
      color: #374151;
    }
    .status-known { background: #ECFDF5; color: #059669; }
    .status-learning { background: #FFFBEB; color: #D97706; }
    .status-new { background: #EFF6FF; color: #2563EB; }
    .translation {
      direction: rtl;
      text-align: right;
      font-size: 13px;
      font-weight: 600;
      color: #4F46E5;
      margin-top: 6px;
    }
    .def { font-size: 12px; color: #374151; margin: 6px 0 0; line-height: 1.45; }
    .example { font-size: 11.5px; color: #4B5563; font-style: italic; margin: 6px 0 0; }
    .context {
      margin: 8px 0 0;
      padding: 6px 8px;
      border-left: 2px solid #4F46E5;
      background: #F9FAFB;
      font-size: 11px;
      color: #4B5563;
      font-style: italic;
    }
    .src { display: block; margin-top: 3px; font-style: normal; color: #6B7280; font-size: 10px; }
    .tags { margin-top: 6px; font-size: 10px; color: #6B7280; }
    @media print {
      body { padding: 12px; }
      .no-print { display: none; }
    }
    .print-bar { margin-bottom: 16px; }
    .print-btn {
      background: #4F46E5; color: #fff; border: none; border-radius: 8px;
      padding: 8px 14px; font-size: 12px; font-weight: 600; cursor: pointer;
    }
  </style>
</head>
<body>
  <div class="print-bar no-print">
    <button class="print-btn" onclick="window.print()">Print / Save as PDF</button>
  </div>
  <header>
    <h1>${title}</h1>
    <span class="subtitle">${subtitle}</span>
  </header>
  <section class="grid">${cards}</section>
</body>
</html>`;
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
