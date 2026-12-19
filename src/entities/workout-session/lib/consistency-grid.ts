import type { WorkoutSession } from "../schema";

export type ConsistencyLevel = 0 | 1 | 2 | 3 | 4;

export interface ConsistencyCell {
  date: Date;
  count: number;
  level: ConsistencyLevel;
}

export interface WeeksRange {
  from: string;
  to: string;
}

const dayKey = (date: Date) => date.toDateString();

/**
 * Weeks oldest first; inside a week, index = weekday (0 = Sunday). The last week
 * holds the most recent 7 days, so no cell lies in the future.
 */
export function buildConsistencyGrid(
  sessions: Pick<WorkoutSession, "endedAt">[],
  weeks = 26,
  now = new Date(),
): ConsistencyCell[][] {
  const countByDay = new Map<string, number>();
  for (const session of sessions) {
    if (!session.endedAt) continue;
    const key = dayKey(new Date(session.endedAt));
    countByDay.set(key, (countByDay.get(key) ?? 0) + 1);
  }

  const counts = [...countByDay.values()].sort((a, b) => a - b);
  const quartile = (fraction: number) =>
    counts[Math.floor(counts.length * fraction)] ?? 1;
  const [q1, q2, q3] = [quartile(0.25), quartile(0.5), quartile(0.75)];
  const toLevel = (count: number): ConsistencyLevel =>
    count === 0 ? 0 : count <= q1 ? 1 : count <= q2 ? 2 : count <= q3 ? 3 : 4;

  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  return Array.from({ length: weeks }, (_, weekIndex) => {
    const weeksBack = weeks - 1 - weekIndex;
    return Array.from({ length: 7 }, (_, weekday) => {
      const date = new Date(today);
      date.setDate(
        today.getDate() - weeksBack * 7 - ((today.getDay() - weekday + 7) % 7),
      );
      const count = countByDay.get(dayKey(date)) ?? 0;
      return { date, count, level: toLevel(count) };
    });
  });
}

export function weeksRangeEndingNow(
  weeks: number,
  now = new Date(),
): WeeksRange {
  const from = new Date(now);
  from.setDate(from.getDate() - weeks * 7);
  return { from: from.toISOString(), to: now.toISOString() };
}
