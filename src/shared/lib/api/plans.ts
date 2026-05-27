import { z } from "zod";
import {
  PlanTemplateListSchema,
  PlanTemplateSchema,
  type PlanTemplate,
  type PlanTemplateInput,
  type PlanTemplateList,
} from "@/entities/plan";
import { apiGet, apiPost, apiPut } from "./client";

// Schema de resposta do bulk-assign (definido aqui; reexportado pela feature)
export const BulkAssignResponseSchema = z.object({
  succeeded: z.array(z.string()),
  failed: z.array(z.object({ athleteId: z.string(), reason: z.string() })),
});
export type BulkAssignResponse = z.infer<typeof BulkAssignResponseSchema>;

const TOKEN = "dev-coach"; // TODO(auth): vem da sessão do coach

export function getPlanTemplates(): Promise<PlanTemplateList> {
  return apiGet("/coach/plan-templates", PlanTemplateListSchema, { token: TOKEN });
}

export function getPlanTemplate(id: string): Promise<PlanTemplate> {
  return apiGet(`/coach/plan-templates/${id}`, PlanTemplateSchema, { token: TOKEN });
}

export function createPlanTemplate(input: PlanTemplateInput): Promise<PlanTemplate> {
  return apiPost("/coach/plan-templates", input, PlanTemplateSchema, { token: TOKEN });
}

export function updatePlanTemplate(id: string, input: PlanTemplateInput): Promise<PlanTemplate> {
  return apiPut(`/coach/plan-templates/${id}`, input, PlanTemplateSchema, { token: TOKEN });
}

export type BulkAssignInput = {
  athleteIds: string[];
  startDate: string;
  coachNotes?: string;
};

export function bulkAssignPlan(
  templateId: string,
  input: BulkAssignInput,
): Promise<BulkAssignResponse> {
  return apiPost(
    `/coach/plan-templates/${templateId}/bulk-assign`,
    input,
    BulkAssignResponseSchema,
    { token: TOKEN },
  );
}
