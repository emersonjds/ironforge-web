// Public API da entity `athlete` (FSD-lite — ver docs/frontend-architecture.md).
export {
  AthleteListItemSchema,
  AthletePageSchema,
  GoalSchema,
  ExperienceSchema,
  RelationStatusSchema,
} from "./schema";
export type { AthleteListItem, AthletePage } from "./schema";
export { filterAthletes } from "./lib/filter";
export type { QuickFilter, FilterCriteria } from "./lib/filter";
export { useCoachAthletes } from "./api/use-coach-athletes";
