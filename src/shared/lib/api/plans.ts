import {
  PlanTemplateListSchema,
  PlanTemplateSchema,
  type PlanTemplate,
  type PlanTemplateInput,
  type PlanTemplateList,
} from "@/entities/plan";
import { apiGet, apiPost, apiPut } from "./client";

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
