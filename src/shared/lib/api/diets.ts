import {
  type DietAssignInput,
  type DietAssignment,
  DietAssignmentSchema,
  type DietBulkAssignInput,
  type DietBulkAssignResponse,
  DietBulkAssignResponseSchema,
  type DietTemplate,
  type DietTemplateFilters,
  type DietTemplateInput,
  type DietTemplateList,
  DietTemplateListSchema,
  type DietTemplatePatchInput,
  DietTemplateSchema,
} from "@/entities/diet";
import { apiDelete, apiGet, apiPatch, apiPost } from "./client";

function toQueryString(filters?: DietTemplateFilters): string {
  if (!filters) return "";
  const params = new URLSearchParams();
  if (filters.search) params.set("search", filters.search);
  if (filters.limit !== undefined) params.set("limit", String(filters.limit));
  if (filters.offset !== undefined)
    params.set("offset", String(filters.offset));
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function getDietTemplates(
  filters?: DietTemplateFilters,
): Promise<DietTemplateList> {
  return apiGet(
    `/diet-templates${toQueryString(filters)}`,
    DietTemplateListSchema,
  );
}

export function getDietTemplate(id: string): Promise<DietTemplate> {
  return apiGet(`/diet-templates/${id}`, DietTemplateSchema);
}

export function createDietTemplate(
  input: DietTemplateInput,
): Promise<DietTemplate> {
  return apiPost("/diet-templates", input, DietTemplateSchema);
}

export function updateDietTemplate(
  id: string,
  input: DietTemplatePatchInput,
): Promise<DietTemplate> {
  return apiPatch(`/diet-templates/${id}`, input, DietTemplateSchema);
}

export function deleteDietTemplate(id: string): Promise<void> {
  return apiDelete(`/diet-templates/${id}`);
}

export function assignDietTemplate(
  templateId: string,
  input: DietAssignInput,
): Promise<DietAssignment> {
  return apiPost(
    `/diet-templates/${templateId}/assign`,
    input,
    DietAssignmentSchema,
  );
}

export function bulkAssignDietTemplate(
  templateId: string,
  input: DietBulkAssignInput,
): Promise<DietBulkAssignResponse> {
  return apiPost(
    `/diet-templates/${templateId}/bulk-assign`,
    input,
    DietBulkAssignResponseSchema,
  );
}

export function getAthleteDiet(athleteId: string): Promise<DietAssignment> {
  return apiGet(`/athletes/${athleteId}/diet`, DietAssignmentSchema);
}
