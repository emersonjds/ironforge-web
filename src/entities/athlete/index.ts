// Public API da entity `athlete` (FSD-lite — ver docs/frontend-architecture.md).
export {
  AthleteSchema,
  AthletePageSchema,
  AthleteUpdateInputSchema,
  GoalSchema,
  ExperienceSchema,
  AthleteStatusSchema,
  UnitSystemSchema,
} from "./schema";
export type { Athlete, AthletePage, AthleteFilters, AthleteUpdateInput, Goal, Experience, AthleteStatus, UnitSystem } from "./schema";
export type { QuickFilter, FilterCriteria } from "./lib/filter";
export { useAthletes, useAthleteCount, useAthleteGoalCounts, OPEN_STATUSES } from "./api/use-athletes";
export { useAthlete } from "./api/use-athlete";
