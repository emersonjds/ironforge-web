import { z } from "zod";

// Contrato real (ironforge-api/docs/openapi.json) — diet-templates + assign/bulk-assign.
// A dieta é texto livre que o personal escreve (ver platform-vision.md — sem banco de
// alimentos, sem macro nativo). Zod é a fonte; tipos via z.infer<>.

export const DietTemplateSchema = z.object({
  id: z.string(),
  coachId: z.string(),
  name: z.string().min(1),
  content: z.string(),
  version: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type DietTemplate = z.infer<typeof DietTemplateSchema>;

/** Envelope paginado (GET /diet-templates). */
export const DietTemplateListSchema = z.object({
  items: z.array(DietTemplateSchema),
  total: z.number().int(),
  limit: z.number().int(),
  offset: z.number().int(),
});
export type DietTemplateList = z.infer<typeof DietTemplateListSchema>;

export const DietTemplateFiltersSchema = z.object({
  search: z.string().optional(),
  limit: z.number().int().optional(),
  offset: z.number().int().optional(),
});
export type DietTemplateFilters = z.infer<typeof DietTemplateFiltersSchema>;

/** Corpo de POST /diet-templates (create). */
export const DietTemplateInputSchema = z.object({
  name: z
    .string()
    .min(2, "Mínimo de 2 caracteres")
    .max(120, "Máx. 120 caracteres"),
  content: z.string().max(20000, "Máx. 20.000 caracteres").optional(),
});
export type DietTemplateInput = z.infer<typeof DietTemplateInputSchema>;

/** Corpo de PATCH /diet-templates/{id} — mesmo shape do create, tudo opcional. */
export const DietTemplatePatchSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  content: z.string().max(20000).optional(),
});
export type DietTemplatePatchInput = z.infer<typeof DietTemplatePatchSchema>;

/**
 * A dieta atribuída (retorno de /assign, /bulk-assign e GET /athletes/{id}/diet) é uma
 * cópia congelada do template no momento da atribuição — editar o template depois NÃO
 * altera quem já a recebeu. `templateId` referencia a origem só para rastreio.
 */
export const DietAssignmentSchema = z.object({
  id: z.string(),
  athleteId: z.string(),
  coachId: z.string(),
  templateId: z.string().nullable(),
  name: z.string(),
  content: z.string(),
  version: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type DietAssignment = z.infer<typeof DietAssignmentSchema>;

/** Corpo de POST /diet-templates/{id}/assign (um único aluno). */
export const DietAssignInputSchema = z.object({
  athleteId: z.string().min(1),
});
export type DietAssignInput = z.infer<typeof DietAssignInputSchema>;

/** Corpo de POST /diet-templates/{id}/bulk-assign (vários alunos). */
export const DietBulkAssignInputSchema = z.object({
  athleteIds: z.array(z.string().min(1)).min(1),
});
export type DietBulkAssignInput = z.infer<typeof DietBulkAssignInputSchema>;

export const DietBulkAssignResponseSchema = z.object({
  items: z.array(DietAssignmentSchema),
});
export type DietBulkAssignResponse = z.infer<
  typeof DietBulkAssignResponseSchema
>;
