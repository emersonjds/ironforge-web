"use client";

import { useQuery } from "@tanstack/react-query";
import type { AssignmentFilters } from "@/entities/plan";
import { getAssignments } from "@/shared/lib/api/assignments";

/** Lista as atribuições de um aluno — plano atual + histórico. */
export function useAssignments(filters: AssignmentFilters) {
  return useQuery({
    queryKey: ["coach", "assignments", filters],
    queryFn: () => getAssignments(filters),
  });
}
