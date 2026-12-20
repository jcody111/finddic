import { describe, expect, it } from "vitest";
import { extractVocabularyCandidates } from "./extractor";

describe("extractVocabularyCandidates", () => {
  it("extracts useful English terms, filters stop words & known words, and keeps context", () => {
    const text =
      "The quiet serendipity of discovering an unfamiliar word inside a compelling paragraph keeps memory resilient. Resilient learners always notice nuance.";

    const existing = new Set(["resilient"]);
    const candidates = extractVocabularyCandidates(text, existing, {
      minLength: 6,
      limit: 10,
    });

    const terms = candidates.map((c) => c.normalizedTerm);
    expect(terms).toContain("serendipity");
    expect(terms).toContain("compelling");
    expect(terms).toContain("unfamiliar");
    expect(terms).toContain("nuance");
    // Already-known word excluded
    expect(terms).not.toContain("resilient");
    // Common stop words excluded
    expect(terms).not.toContain("always");
    expect(terms).not.toContain("inside");

    const serendipity = candidates.find((c) => c.normalizedTerm === "serendipity");
    expect(serendipity?.sentence).toContain("compelling paragraph");
  });
});
