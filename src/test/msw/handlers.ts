// Fonte única de handlers vive em shared/lib/msw (reusada por dev e testes).
export { handlers, makeAthlete, devAthletes, resetAthletes } from "@/shared/lib/msw/handlers";
export { resetPlanTemplates, resetAssignments } from "@/shared/lib/msw/plan-handlers";
