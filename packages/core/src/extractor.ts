import { extractSentenceAroundSelection, normalizeTerm } from "@lexora/utils";

export interface ExtractedCandidate {
  term: string;
  normalizedTerm: string;
  frequency: number;
  score: number;
  sentence: string;
}

const STOP_WORDS = new Set([
  "the", "and", "for", "are", "but", "not", "you", "all", "can", "had", "her",
  "was", "one", "our", "out", "day", "get", "has", "him", "his", "how", "man",
  "new", "now", "old", "see", "two", "way", "who", "boy", "did", "its", "let",
  "put", "say", "she", "too", "use", "that", "with", "have", "this", "will",
  "your", "from", "they", "know", "want", "been", "good", "much", "some", "time",
  "very", "when", "come", "here", "just", "like", "long", "make", "many", "more",
  "only", "over", "such", "take", "than", "them", "well", "were", "what", "when",
  "which", "while", "where", "there", "their", "about", "after", "again", "being",
  "could", "every", "first", "found", "great", "might", "never", "other", "right",
  "shall", "since", "still", "these", "thing", "think", "those", "three", "under",
  "until", "would", "years", "going", "going", "into", "also", "back", "even",
  "most", "must", "need", "next", "same", "some", "then", "thus", "upon", "used",
  "want", "were", "whom", "whose", "within", "without", "across", "always",
  "another", "around", "because", "before", "behind", "between", "cannot",
  "during", "enough", "having", "however", "inside", "itself", "making", "myself",
  "people", "really", "should", "through", "toward", "towards", "wanted", "yourself",
]);

/**
 * Platform-independent offline vocabulary extractor.
 * Scans English prose, filters stop words and already-saved terms, and returns ranked
 * candidates paired with their original surrounding sentence.
 */
export function extractVocabularyCandidates(
  text: string,
  existingNormalizedTerms: Set<string>,
  options?: { minLength?: number; limit?: number },
): ExtractedCandidate[] {
  const minLength = options?.minLength ?? 5;
  const limit = options?.limit ?? 24;

  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return [];

  const tokenRegex = /\b[A-Za-z][A-Za-z'-]{2,}\b/g;
  const counts = new Map<
    string,
    { term: string; count: number; firstIndex: number }
  >();

  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(cleaned)) !== null) {
    const raw = match[0].replace(/^['-]+|['-]+$/g, "");
    const normalized = normalizeTerm(raw);
    if (!normalized || normalized.length < minLength) continue;
    if (STOP_WORDS.has(normalized)) continue;
    if (existingNormalizedTerms.has(normalized)) continue;

    const prev = counts.get(normalized);
    if (prev) {
      prev.count += 1;
    } else {
      counts.set(normalized, {
        term: raw.toLowerCase(),
        count: 1,
        firstIndex: match.index,
      });
    }
  }

  const candidates: ExtractedCandidate[] = [];
  for (const [normalizedTerm, info] of counts.entries()) {
    // Score favors informative, longer vocabulary words while rewarding repeats mildly
    const lengthBonus = Math.min(info.term.length, 14) * 1.2;
    const freqBonus = Math.min(info.count, 5) * 1.8;
    const score = +(lengthBonus + freqBonus).toFixed(2);
    const sentence = extractSentenceAroundSelection(cleaned, info.term, info.firstIndex);

    candidates.push({
      term: info.term,
      normalizedTerm,
      frequency: info.count,
      score,
      sentence,
    });
  }

  return candidates
    .sort((a, b) => b.score - a.score || a.term.localeCompare(b.term))
    .slice(0, limit);
}
