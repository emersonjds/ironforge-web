// Public API da entity `athlete` (FSD-lite — ver docs/frontend-architecture.md).

export { useAthlete } from "./api/use-athlete";
export {
  OPEN_STATUSES,
  useAthleteCount,
  useAthleteGoalCounts,
  useAthletes,
} from "./api/use-athletes";
export type { FilterCriteria, QuickFilter } from "./lib/filter";
export type {
  Athlete,
  AthleteFilters,
  AthletePage,
  AthleteStatus,
  AthleteUpdateInput,
  Experience,
  Goal,
  UnitSystem,
} from "./schema";
export {
  AthletePageSchema,
  AthleteSchema,
  AthleteStatusSchema,
  AthleteUpdateInputSchema,
  ExperienceSchema,
  GoalSchema,
  UnitSystemSchema,
} from "./schema";
