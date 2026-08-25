import type { z } from "zod";
import type { GoalSchema, AthleteStatusSchema } from "../schema";
import type { Athlete } from "../schema";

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

const norm = (s: string) =>
  s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/**
 * Filtra a lista de alunos por busca de nome + filtro rápido. Pura.
 * GET /athletes só suporta `status` no servidor — busca e filtro por
 * objetivo continuam client-side sobre a lista completa já carregada.
 */
export function filterAthletes(items: Athlete[], criteria: FilterCriteria): Athlete[] {
  const q = norm(criteria.search.trim());

  return items.filter((a) => {
    if (q && !norm(a.displayName).includes(q)) return false;
    switch (criteria.quickFilter.kind) {
      case "status":
        return a.status === criteria.quickFilter.status;
      case "goal":
        return a.goal === criteria.quickFilter.goal;
      default:
        return true;
    }
  });
}
