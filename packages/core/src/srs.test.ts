import { describe, expect, it } from "vitest";
import { LexoraService } from "./index";
import { createMemoryRepositories } from "./memory-repositories";
import { computeStreakDays, previewIntervals, scheduleReview } from "./srs";

describe("SM-2 Spaced Repetition (@lexora/core/srs)", () => {
  it("progresses intervals across Good ratings and resets on Again", () => {
    const t0 = new Date("2026-12-20T10:00:00.000Z");

    const r1 = scheduleReview(null, "w1", "good", t0);
    expect(r1.nextState.intervalDays).toBe(1);
    expect(r1.nextState.repetitions).toBe(1);
    expect(r1.suggestedStatus).toBe("learning");

    const r2 = scheduleReview(r1.nextState, "w1", "good", t0);
    expect(r2.nextState.intervalDays).toBe(6);
    expect(r2.nextState.repetitions).toBe(2);

    const r3 = scheduleReview(r2.nextState, "w1", "easy", t0);
    expect(r3.nextState.intervalDays).toBeGreaterThanOrEqual(10);
    expect(r3.suggestedStatus).toBe("known");

    const rAgain = scheduleReview(r3.nextState, "w1", "again", t0);
    expect(rAgain.nextState.intervalDays).toBe(0);
    expect(rAgain.nextState.repetitions).toBe(0);
    expect(rAgain.nextState.lapses).toBe(1);
    expect(rAgain.suggestedStatus).toBe("learning");
  });

  it("produces interval previews for all four ratings", () => {
    const previews = previewIntervals(null, "w1", new Date("2026-12-20T10:00:00.000Z"));
    expect(previews.again.intervalDays).toBe(0);
    expect(previews.hard.intervalDays).toBe(1);
    expect(previews.good.intervalDays).toBe(1);
    expect(previews.easy.intervalDays).toBe(4);
  });

  it("computes consecutive daily streaks accurately", () => {
    const now = new Date("2026-12-20T12:00:00.000Z");
    const logs = [
      { id: "1", wordId: "w1", rating: "good" as const, reviewedAt: "2026-12-20T09:00:00.000Z", previousIntervalDays: 0, nextIntervalDays: 1 },
      { id: "2", wordId: "w1", rating: "good" as const, reviewedAt: "2026-12-19T09:00:00.000Z", previousIntervalDays: 0, nextIntervalDays: 1 },
      { id: "3", wordId: "w1", rating: "good" as const, reviewedAt: "2026-12-18T09:00:00.000Z", previousIntervalDays: 0, nextIntervalDays: 1 },
      { id: "4", wordId: "w1", rating: "good" as const, reviewedAt: "2026-12-15T09:00:00.000Z", previousIntervalDays: 0, nextIntervalDays: 1 },
    ];
    expect(computeStreakDays(logs, now)).toBe(3);
  });

  it("persists reviews, updates word status, and cleans up on word delete", async () => {
    const repos = createMemoryRepositories();
    const service = new LexoraService(repos);
    const { word } = await service.quickAddWord({ term: "lucid", learningStatus: "new" });

    const { word: updated, state } = await service.submitWordReview(word.id, "easy");
    expect(state.intervalDays).toBe(4);
    expect(updated.learningStatus).toBe("learning");

    const snap1 = await service.getSnapshot();
    expect(snap1.reviewStates).toHaveLength(1);
    expect(snap1.reviewLogs).toHaveLength(1);

    await service.deleteWord(word.id);
    const snap2 = await service.getSnapshot();
    expect(snap2.reviewStates).toHaveLength(0);
    expect(snap2.reviewLogs).toHaveLength(0);
  });
});
