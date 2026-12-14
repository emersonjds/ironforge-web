import {
  type AssignInput,
  type Assignment,
  AssignmentSchema,
  type BulkAssignInput,
  type BulkAssignResponse,
  BulkAssignResponseSchema,
  type PlanTemplate,
  type PlanTemplateFilters,
  type PlanTemplateInput,
  type PlanTemplateList,
  PlanTemplateListSchema,
  type PlanTemplatePatchInput,
  PlanTemplateSchema,
} from "@/entities/plan";
import { apiDelete, apiGet, apiPatch, apiPost } from "./client";

function toQueryString(filters?: PlanTemplateFilters): string {
  if (!filters) return "";
  const params = new URLSearchParams();
  if (filters.targetLevel) params.set("targetLevel", filters.targetLevel);
  if (filters.targetGoal) params.set("targetGoal", filters.targetGoal);
  if (filters.search) params.set("search", filters.search);
  if (filters.limit !== undefined) params.set("limit", String(filters.limit));
  if (filters.offset !== undefined)
    params.set("offset", String(filters.offset));
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function getPlanTemplates(
  filters?: PlanTemplateFilters,
): Promise<PlanTemplateList> {
  return apiGet(
    `/plan-templates${toQueryString(filters)}`,
    PlanTemplateListSchema,
  );
}

export function getPlanTemplate(id: string): Promise<PlanTemplate> {
  return apiGet(`/plan-templates/${id}`, PlanTemplateSchema);
}

export function createPlanTemplate(
  input: PlanTemplateInput,
): Promise<PlanTemplate> {
  return apiPost("/plan-templates", input, PlanTemplateSchema);
}

export function updatePlanTemplate(
  id: string,
  input: PlanTemplatePatchInput,
): Promise<PlanTemplate> {
  return apiPatch(`/plan-templates/${id}`, input, PlanTemplateSchema);
}

export function deletePlanTemplate(id: string): Promise<void> {
  return apiDelete(`/plan-templates/${id}`);
}

export function assignPlanTemplate(
  templateId: string,
  input: AssignInput,
): Promise<Assignment> {
  return apiPost(
    `/plan-templates/${templateId}/assign`,
    input,
    AssignmentSchema,
  );
}

export function bulkAssignPlanTemplate(
  templateId: string,
  input: BulkAssignInput,
): Promise<BulkAssignResponse> {
  return apiPost(
    `/plan-templates/${templateId}/bulk-assign`,
    input,
    BulkAssignResponseSchema,
  );
}
