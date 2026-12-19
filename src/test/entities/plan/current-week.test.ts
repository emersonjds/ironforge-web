import { describe, expect, it } from "vitest";
import { currentWeek } from "@/entities/plan";

describe("currentWeek", () => {
  it("clamps to week 1 before the start date", () => {
    expect(currentWeek("2026-06-10", 8, new Date(2026, 5, 1, 9))).toBe(1);
  });

  it("is week 1 on the start date and week 2 seven days later", () => {
    expect(currentWeek("2026-06-01", 8, new Date(2026, 5, 1, 0, 5))).toBe(1);
    expect(currentWeek("2026-06-01", 8, new Date(2026, 5, 7, 23, 59))).toBe(1);
    expect(currentWeek("2026-06-01", 8, new Date(2026, 5, 8, 0, 1))).toBe(2);
  });

  it("counts mid plan weeks", () => {
    expect(currentWeek("2026-06-01", 8, new Date(2026, 5, 24, 12))).toBe(4);
  });

  it("clamps to the last week after the plan ends", () => {
    expect(currentWeek("2026-06-01", 8, new Date(2026, 11, 19, 12))).toBe(8);
  });
});
