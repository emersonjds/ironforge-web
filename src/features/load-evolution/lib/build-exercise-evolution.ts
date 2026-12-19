import type { LoadHistoryEntry } from "../api/load-history";

export interface EvolutionPoint {
  sessionId: string;
  performedAt: string;
  weight: number;
  reps: number;
  e1rm: number;
}

const isBetter = (candidate: LoadHistoryEntry, current: LoadHistoryEntry) =>
  candidate.weight > current.weight ||
  (candidate.weight === current.weight && candidate.reps > current.reps);

/** Best set per session (heaviest, more reps on a tie) with its Epley 1RM, oldest first. */
export function buildExerciseEvolution(
  entries: LoadHistoryEntry[],
): EvolutionPoint[] {
  const bestBySession = new Map<string, LoadHistoryEntry>();
  for (const entry of entries) {
    const current = bestBySession.get(entry.sessionId);
    if (!current || isBetter(entry, current))
      bestBySession.set(entry.sessionId, entry);
  }
  return Array.from(bestBySession.values())
    .sort((left, right) => left.performedAt.localeCompare(right.performedAt))
    .map(({ sessionId, performedAt, weight, reps }) => ({
      sessionId,
      performedAt,
      weight,
      reps,
      e1rm: Math.round(weight * (1 + reps / 30) * 10) / 10,
    }));
}
