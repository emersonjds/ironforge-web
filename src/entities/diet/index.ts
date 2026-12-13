// Public API da entity `diet` (FSD-lite — ver docs/frontend-architecture.md).
export {
  DietTemplateSchema,
  DietTemplateListSchema,
  DietTemplateFiltersSchema,
  DietTemplateInputSchema,
  DietTemplatePatchSchema,
  DietAssignmentSchema,
  DietAssignInputSchema,
  DietBulkAssignInputSchema,
  DietBulkAssignResponseSchema,
} from "./schema";
export type {
  DietTemplate,
  DietTemplateList,
  DietTemplateFilters,
  DietTemplateInput,
  DietTemplatePatchInput,
  DietAssignment,
  DietAssignInput,
  DietBulkAssignInput,
  DietBulkAssignResponse,
} from "./schema";
