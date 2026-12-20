import { describe, expect, it } from "vitest";
import { LexoraService } from "./index";
import { createMemoryRepositories } from "./memory-repositories";

describe("LexoraService", () => {
  it("prevents duplicate word entries and links additional collections and sources", async () => {
    const repos = createMemoryRepositories();
    const service = new LexoraService(repos);

    const col1 = await service.createCollection({ title: "Books", sourceType: "book" });
    const col2 = await service.createCollection({ title: "Articles", sourceType: "article" });
    const src1 = await service.createSource({ title: "Book A", type: "book" });
    const src2 = await service.createSource({ title: "Article B", type: "article" });

    const first = await service.quickAddWord({
      term: "Serendipity",
      collectionIds: [col1.id],
      sourceId: src1.id,
      originalSentence: "Pure serendipity brought them together.",
      pageNumber: 12,
    });
    expect(first.isDuplicate).toBe(false);

    const second = await service.quickAddWord({
      term: "  serendipity, ",
      translation: "اتفاق خوشایند",
      collectionIds: [col2.id],
      sourceId: src2.id,
      originalSentence: "Curiosity invites serendipity.",
    });

    expect(second.isDuplicate).toBe(true);
    expect(second.word.id).toBe(first.word.id);
    expect(second.word.term).toBe("Serendipity"); // preserves original capitalization
    expect(second.word.translation).toBe("اتفاق خوشایند");
    expect(second.word.collectionIds.sort()).toEqual([col1.id, col2.id].sort());
    expect(second.word.sources).toHaveLength(2);

    const snapshot = await service.getSnapshot();
    expect(snapshot.words).toHaveLength(1);
  });

  it("preserves source context when updating a word", async () => {
    const repos = createMemoryRepositories();
    const service = new LexoraService(repos);
    const src = await service.createSource({ title: "PDF Guide", type: "pdf" });

    const { word } = await service.quickAddWord({
      term: "resilient",
      sourceId: src.id,
      originalSentence: "Systems should be resilient.",
      pageNumber: 7,
    });

    const updated = await service.updateWord(word.id, {
      definition: "Able to recover quickly",
      learningStatus: "known",
    });

    expect(updated.sources).toHaveLength(1);
    expect(updated.sources[0]?.originalSentence).toBe("Systems should be resilient.");
    expect(updated.sources[0]?.pageNumber).toBe(7);
    expect(updated.learningStatus).toBe("known");
  });

  it("keeps words safe when a collection is deleted", async () => {
    const repos = createMemoryRepositories();
    const service = new LexoraService(repos);
    const col = await service.createCollection({ title: "Temp", sourceType: "manual" });
    const { word } = await service.quickAddWord({ term: "ephemeral", collectionIds: [col.id] });

    await service.deleteCollection(col.id);
    const after = await service.getWordById(word.id);
    expect(after).not.toBeNull();
    expect(after?.collectionIds).toEqual([]);
  });

  it("exports and re-imports valid JSON backups", async () => {
    const repos1 = createMemoryRepositories();
    const service1 = new LexoraService(repos1);
    await service1.quickAddWord({ term: "lucid", translation: "روشن و واضح" });
    const backup = await service1.exportJsonBackup();

    const repos2 = createMemoryRepositories();
    const service2 = new LexoraService(repos2);
    const result = await service2.importJsonBackup(backup, "replace");
    expect(result.wordsCount).toBe(1);
    const snap = await service2.getSnapshot();
    expect(snap.words[0]?.term).toBe("lucid");
  });
});
