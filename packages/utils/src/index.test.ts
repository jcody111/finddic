import { describe, expect, it } from "vitest";
import {
  extractSentenceAroundSelection,
  normalizeTags,
  normalizeTerm,
  parseTagsInput,
  wordsToAnkiTsv,
  wordsToCsv,
} from "./index";

describe("@lexora/utils", () => {
  it("normalizes terms for duplicate detection", () => {
    expect(normalizeTerm("  Ephemeral,  ")).toBe("ephemeral");
    expect(normalizeTerm("“Take  for   granted.”")).toBe("take for granted");
    expect(normalizeTerm("SERENDIPITY!")).toBe("serendipity");
  });

  it("deduplicates tags case-insensitively", () => {
    expect(normalizeTags(["#Novel", "novel", " Verb ", ""])).toEqual(["Novel", "Verb"]);
    expect(parseTagsInput("reading, Reading, vocab")).toEqual(["reading", "vocab"]);
  });

  it("extracts the surrounding sentence", () => {
    const text =
      "First sentence here. Good habits are surprisingly resilient over time! Third sentence follows.";
    expect(extractSentenceAroundSelection(text, "resilient")).toBe(
      "Good habits are surprisingly resilient over time!",
    );
  });

  it("exports CSV with UTF-8 BOM and proper escaping", () => {
    const csv = wordsToCsv(
      [
        {
          id: "w1",
          term: "Resilient",
          normalizedTerm: "resilient",
          translation: "انعطاف‌پذیر، مقاوم",
          definition: "Able to withstand or recover quickly",
          learningStatus: "learning",
          tags: ["habits"],
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-02T00:00:00.000Z",
          collectionIds: ["c1"],
          sources: [
            {
              id: "ws1",
              wordId: "w1",
              sourceId: "s1",
              originalSentence: 'She was "resilient".',
              pageNumber: 42,
              createdAt: "2026-01-01T00:00:00.000Z",
            },
          ],
        },
      ],
      new Map([["c1", "Atomic Habits"]]),
      new Map([
        [
          "s1",
          {
            id: "s1",
            title: "Atomic Habits",
            type: "book",
            createdAt: "2026-01-01T00:00:00.000Z",
            updatedAt: "2026-01-01T00:00:00.000Z",
          },
        ],
      ]),
    );

    expect(csv.startsWith("\uFEFFTerm,")).toBe(true);
    expect(csv).toContain("انعطاف‌پذیر، مقاوم");
    expect(csv).toContain("Atomic Habits (p. 42)");
    expect(csv).toContain('"She was ""resilient""."');
  });

  it("exports Anki TSV with headers, front/back HTML, and underscore tags", () => {
    const tsv = wordsToAnkiTsv(
      [
        {
          id: "w1",
          term: "Resilient",
          normalizedTerm: "resilient",
          translation: "تاب‌آور",
          pronunciation: "/rɪˈzɪl.jənt/",
          learningStatus: "learning",
          tags: ["daily reading", "adj"],
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
          collectionIds: [],
          sources: [
            {
              id: "ws1",
              wordId: "w1",
              sourceId: "s1",
              originalSentence: "Be resilient.",
              pageNumber: 9,
              createdAt: "2026-01-01T00:00:00.000Z",
            },
          ],
        },
      ],
      new Map([
        [
          "s1",
          {
            id: "s1",
            title: "Book One",
            type: "book",
            createdAt: "2026-01-01T00:00:00.000Z",
            updatedAt: "2026-01-01T00:00:00.000Z",
          },
        ],
      ]),
    );

    expect(tsv).toContain("#separator:tab");
    expect(tsv).toContain("<b>Resilient</b>");
    expect(tsv).toContain("تاب‌آور");
    expect(tsv).toContain("Book One (p. 9)");
    expect(tsv).toContain("daily_reading adj");
  });
});
