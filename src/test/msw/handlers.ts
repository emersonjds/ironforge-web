// Fonte única de handlers vive em shared/lib/msw (reusada por dev e testes).
export {
  devAthletes,
  handlers,
  makeAthlete,
  resetAthletes,
} from "@/shared/lib/msw/handlers";
export {
  resetAssignments,
  resetPlanTemplates,
} from "@/shared/lib/msw/plan-handlers";
