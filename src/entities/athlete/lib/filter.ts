import type { z } from "zod";
import type { GoalSchema } from "../schema";
import type { AthleteListItem } from "../schema";

type Goal = z.infer<typeof GoalSchema>;

export type QuickFilter =
  | { kind: "all" }
  | { kind: "no_plan" }
  | { kind: "inactive" }
  | { kind: "goal"; goal: Goal };

export type FilterCriteria = {
  search: string;
  quickFilter: QuickFilter;
  /** injetável p/ teste determinístico; default Date.now() */
  now?: number;
};

const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

const norm = (s: string) =>
  s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Filtra a lista de alunos por busca de nome + filtro rápido. Pura. */
export function filterAthletes(
  items: AthleteListItem[],
  criteria: FilterCriteria,
): AthleteListItem[] {
  const now = criteria.now ?? Date.now();
  const q = norm(criteria.search.trim());

  return items.filter((a) => {
    if (q && !norm(a.displayName).includes(q)) return false;
    switch (criteria.quickFilter.kind) {
      case "no_plan":
        return !a.hasActivePlan;
      case "inactive":
        return a.lastSessionAt == null || now - Date.parse(a.lastSessionAt) > SEVEN_DAYS;
      case "goal":
        return a.goal === criteria.quickFilter.goal;
      default:
        return true;
    }
  });
}
