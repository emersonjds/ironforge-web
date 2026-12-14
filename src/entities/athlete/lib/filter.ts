import type { z } from "zod";
import type { GoalSchema, AthleteStatusSchema } from "../schema";

type Goal = z.infer<typeof GoalSchema>;
type AthleteStatus = z.infer<typeof AthleteStatusSchema>;

export type QuickFilter =
  | { kind: "all" }
  | { kind: "status"; status: AthleteStatus }
  | { kind: "goal"; goal: Goal };

export type FilterCriteria = {
  search: string;
  quickFilter: QuickFilter;
};
