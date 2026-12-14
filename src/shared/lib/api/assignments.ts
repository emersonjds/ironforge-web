import {
  type Assignment,
  type AssignmentFilters,
  type AssignmentList,
  AssignmentListSchema,
  AssignmentSchema,
  type AssignmentUpdateInput,
} from "@/entities/plan";
import { apiDelete, apiGet, apiPatch } from "./client";

function toQueryString(filters?: AssignmentFilters): string {
  if (!filters) return "";
  const params = new URLSearchParams();
  if (filters.athleteId) params.set("athleteId", filters.athleteId);
  if (filters.status) params.set("status", filters.status);
  if (filters.limit !== undefined) params.set("limit", String(filters.limit));
  if (filters.offset !== undefined)
    params.set("offset", String(filters.offset));
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function getAssignments(
  filters?: AssignmentFilters,
): Promise<AssignmentList> {
  return apiGet(`/assignments${toQueryString(filters)}`, AssignmentListSchema);
}

export function getAssignment(id: string): Promise<Assignment> {
  return apiGet(`/assignments/${id}`, AssignmentSchema);
}

export function updateAssignment(
  id: string,
  input: AssignmentUpdateInput,
): Promise<Assignment> {
  return apiPatch(`/assignments/${id}`, input, AssignmentSchema);
}

export function deleteAssignment(id: string): Promise<void> {
  return apiDelete(`/assignments/${id}`);
}
