/**
 * Optional future AI vocabulary assistant contract.
 * Keeps UI and core decoupled from any specific LLM vendor or backend proxy.
 */
export interface AiWordSuggestion {
  definition?: string;
  translation?: string;
  pronunciation?: string;
  examples?: string[];
}

export interface IAiVocabularyProvider {
  readonly id: string;
  suggest(term: string, contextSentence?: string): Promise<AiWordSuggestion>;
}
