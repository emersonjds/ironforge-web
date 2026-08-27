"use client";

import { useQuery } from "@tanstack/react-query";
import { getAssignments } from "@/shared/lib/api/assignments";
import type { AssignmentFilters } from "@/entities/plan";

/** Lista as atribuições de um aluno — plano atual + histórico. */
export function useAssignments(filters: AssignmentFilters) {
  return useQuery({
    queryKey: ["coach", "assignments", filters],
    queryFn: () => getAssignments(filters),
  });
}
