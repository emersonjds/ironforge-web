import { describe, expect, it } from "vitest";
import {
  buildConsistencyGrid,
  weeksRangeEndingNow,
} from "@/entities/workout-session";

// Wednesday, 2026-12-16, 15:00 local time
const NOW = new Date(2026, 11, 16, 15, 0, 0);

function endedOn(year: number, month: number, day: number, hour = 10) {
  return { endedAt: new Date(year, month, day, hour).toISOString() };
}

function levelOn(
  grid: ReturnType<typeof buildConsistencyGrid>,
  year: number,
  month: number,
  day: number,
) {
  const target = new Date(year, month, day).toDateString();
  return grid.flat().find((cell) => cell.date.toDateString() === target);
}

describe("buildConsistencyGrid", () => {
  it("builds 26 weeks of 7 days, the last week ending today on its weekday row", () => {
    const grid = buildConsistencyGrid([], 26, NOW);

    expect(grid).toHaveLength(26);
    expect(grid.every((week) => week.length === 7)).toBe(true);
    const lastWeek = grid[25]!;
    expect(lastWeek[3]!.date.toDateString()).toBe(NOW.toDateString());
    expect(lastWeek[0]!.date.toDateString()).toBe(
      new Date(2026, 11, 13).toDateString(),
    );
    expect(lastWeek[4]!.date.toDateString()).toBe(
      new Date(2026, 11, 10).toDateString(),
    );
    expect(grid.flat().every((cell) => cell.date <= NOW)).toBe(true);
  });

  it("ignores open sessions and paints a day once for two sessions", () => {
    const grid = buildConsistencyGrid(
      [{ endedAt: null }, endedOn(2026, 11, 14, 8), endedOn(2026, 11, 14, 19)],
      26,
      NOW,
    );

    const painted = grid.flat().filter((cell) => cell.level > 0);
    expect(painted).toHaveLength(1);
    expect(levelOn(grid, 2026, 11, 14)?.count).toBe(2);
  });

  it("grades levels 1 to 4 by quartile of the daily count", () => {
    const sessions = [1, 2, 3, 4, 5].flatMap((count) =>
      Array.from({ length: count }, () => endedOn(2026, 11, count)),
    );
    const grid = buildConsistencyGrid(sessions, 26, NOW);

    // quartiles of [1, 2, 3, 4, 5] by index floor(n * q): 2, 3, 4
    expect(levelOn(grid, 2026, 11, 1)?.level).toBe(1);
    expect(levelOn(grid, 2026, 11, 2)?.level).toBe(1);
    expect(levelOn(grid, 2026, 11, 3)?.level).toBe(2);
    expect(levelOn(grid, 2026, 11, 4)?.level).toBe(3);
    expect(levelOn(grid, 2026, 11, 5)?.level).toBe(4);
    expect(levelOn(grid, 2026, 11, 6)?.level).toBe(0);
  });
});

describe("weeksRangeEndingNow", () => {
  it("spans the given weeks back from now", () => {
    const range = weeksRangeEndingNow(26, NOW);

    expect(range.to).toBe(NOW.toISOString());
    expect(range.from).toBe(new Date(2026, 5, 17, 15, 0, 0).toISOString());
  });
});
