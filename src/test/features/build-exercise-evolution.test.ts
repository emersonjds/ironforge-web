import { describe, expect, it } from "vitest";
import {
  buildExerciseEvolution,
  type LoadHistoryEntry,
} from "@/features/load-evolution";

function entry(over: Partial<LoadHistoryEntry>): LoadHistoryEntry {
  return {
    id: "lh",
    athleteId: "ath_1",
    exerciseId: "ex_1",
    sessionId: "s1",
    setLogId: "set",
    weight: 80,
    reps: 8,
    rir: 2,
    setType: "working",
    performedAt: "2026-12-01T12:00:00.000Z",
    ...over,
  };
}

describe("buildExerciseEvolution", () => {
  it("keeps the heaviest set per session, more reps on a tie, oldest first", () => {
    const points = buildExerciseEvolution([
      entry({
        sessionId: "s2",
        weight: 100,
        reps: 5,
        performedAt: "2026-12-08T12:00:00.000Z",
      }),
      entry({
        sessionId: "s1",
        weight: 80,
        reps: 6,
        performedAt: "2026-12-01T12:00:00.000Z",
      }),
      entry({
        sessionId: "s1",
        weight: 80,
        reps: 8,
        performedAt: "2026-12-01T12:05:00.000Z",
      }),
      entry({
        sessionId: "s2",
        weight: 90,
        reps: 10,
        performedAt: "2026-12-08T12:05:00.000Z",
      }),
      entry({
        sessionId: "s1",
        weight: 70,
        reps: 12,
        performedAt: "2026-12-01T12:10:00.000Z",
      }),
    ]);

    expect(points).toEqual([
      {
        sessionId: "s1",
        performedAt: "2026-12-01T12:05:00.000Z",
        weight: 80,
        reps: 8,
        e1rm: 101.3,
      },
      {
        sessionId: "s2",
        performedAt: "2026-12-08T12:00:00.000Z",
        weight: 100,
        reps: 5,
        e1rm: 116.7,
      },
    ]);
  });

  it("returns no points without entries", () => {
    expect(buildExerciseEvolution([])).toEqual([]);
  });
});
