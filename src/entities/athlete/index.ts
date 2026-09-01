// Public API da entity `athlete` (FSD-lite — ver docs/frontend-architecture.md).
export {
  AthleteSchema,
  AthleteListSchema,
  AthleteUpdateInputSchema,
  GoalSchema,
  ExperienceSchema,
  AthleteStatusSchema,
  UnitSystemSchema,
} from "./schema";
export type { Athlete, AthleteUpdateInput, Goal, Experience, AthleteStatus, UnitSystem } from "./schema";
export { filterAthletes } from "./lib/filter";
export type { QuickFilter, FilterCriteria } from "./lib/filter";
export { useAthletes } from "./api/use-athletes";
export { useAthlete } from "./api/use-athlete";
