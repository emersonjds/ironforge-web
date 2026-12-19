import { z } from "zod";

// Espelha ironforge-api/docs/openapi.json (/exercises). ownerCoachId null = catálogo global, somente leitura.
export const MUSCLE_LABELS = {
  chest: "Peito",
  back_lats: "Dorsais",
  back_upper: "Costas (alta)",
  back_lower: "Lombar",
  quads: "Quadríceps",
  hamstrings: "Posteriores de coxa",
  glutes: "Glúteos",
  calves: "Panturrilhas",
  shoulders_front: "Deltoide anterior",
  shoulders_side: "Deltoide lateral",
  shoulders_rear: "Deltoide posterior",
  biceps: "Bíceps",
  triceps: "Tríceps",
  forearms: "Antebraços",
  core: "Core",
} as const;

export const EQUIPMENT_LABELS = {
  barbell: "Barra",
  dumbbell: "Halter",
  machine: "Máquina",
  cable: "Cabo / polia",
  bodyweight: "Peso corporal",
  kettlebell: "Kettlebell",
  smith: "Smith",
  band: "Elástico",
} as const;

export const MOVEMENT_PATTERN_LABELS = {
  push_h: "Empurrar horizontal",
  push_v: "Empurrar vertical",
  pull_h: "Puxar horizontal",
  pull_v: "Puxar vertical",
  squat: "Agachar",
  hinge: "Dobradiça de quadril",
  lunge: "Avanço",
  carry: "Carregar",
  isolation: "Isolado",
} as const;

const enumOf = <T extends Record<string, string>>(labels: T) =>
  z.enum(Object.keys(labels) as [keyof T & string, ...(keyof T & string)[]]);

export const MuscleSchema = enumOf(MUSCLE_LABELS);
export const EquipmentSchema = enumOf(EQUIPMENT_LABELS);
export const MovementPatternSchema = enumOf(MOVEMENT_PATTERN_LABELS);

export const ExerciseSchema = z.object({
  id: z.string(),
  name: z.string(),
  ownerCoachId: z.string().nullable().optional(),
  primaryMuscle: MuscleSchema.optional(),
  equipment: EquipmentSchema.optional(),
  movementPattern: MovementPatternSchema.optional(),
  baseExerciseId: z.string().nullable().optional(),
  variationType: z.string().nullable().optional(),
  equipmentDetail: z.string().nullable().optional(),
});
export type Exercise = z.infer<typeof ExerciseSchema>;

export const ExerciseInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Informe ao menos 2 caracteres")
    .max(120, "Máx. 120 caracteres"),
  primaryMuscle: MuscleSchema,
  equipment: EquipmentSchema,
  movementPattern: MovementPatternSchema,
  baseExerciseId: z.string().nullable().optional(),
});
export type ExerciseInput = z.infer<typeof ExerciseInputSchema>;

export const ExerciseListItemSchema = ExerciseSchema.extend({
  variationCount: z.number().int().min(0),
  baseName: z.string().nullable(),
});
export type ExerciseListItem = z.infer<typeof ExerciseListItemSchema>;

export const ExerciseListResponseSchema = z.object({
  items: z.array(ExerciseListItemSchema),
  total: z.number().int().min(0),
  limit: z.number().int().positive(),
  offset: z.number().int().min(0),
});
export type ExerciseListResponse = z.infer<typeof ExerciseListResponseSchema>;
