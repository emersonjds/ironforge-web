import { z } from "zod";
import {
  PerformerGenderSchema,
  PlaybackSchema,
  VideoSourceSchema,
} from "@/entities/video";

// Réplica de ironforge-api/src/modules/videos/schema.ts (demoSchema) — vínculo
// vídeo ↔ exercício, dono do próprio vínculo: usar um vídeo do catálogo e
// escrever a própria coachNote é caso de uso normal, não exceção.
export const DemoCoachSchema = z.object({
  id: z.string(),
  name: z.string(),
  avatarUrl: z.string().nullable(),
});
export type DemoCoach = z.infer<typeof DemoCoachSchema>;

export const ExerciseDemoSchema = z.object({
  exerciseId: z.string(),
  videoId: z.string(),
  isPrimary: z.boolean(),
  coachNote: z.string().nullable(),
  title: z.string(),
  source: VideoSourceSchema,
  performerGender: PerformerGenderSchema,
  ownedByCoach: z.boolean(),
  // null quando o vídeo é do catálogo da plataforma (não copiado, só vinculado).
  coach: DemoCoachSchema.nullable(),
  playback: PlaybackSchema,
});
export type ExerciseDemo = z.infer<typeof ExerciseDemoSchema>;

export const LinkExerciseDemoInputSchema = z.object({
  videoId: z.string(),
  isPrimary: z.boolean().default(false),
  coachNote: z
    .string()
    .max(280, "Máximo de 280 caracteres")
    .nullable()
    .default(null),
});
export type LinkExerciseDemoInput = z.infer<typeof LinkExerciseDemoInputSchema>;

// Resposta de POST/PATCH /exercises/{id}/demos — recorte de ExerciseDemoSchema.
export const ExerciseDemoLinkSchema = z.object({
  exerciseId: z.string(),
  videoId: z.string(),
  isPrimary: z.boolean(),
  coachNote: z.string().nullable(),
});
export type ExerciseDemoLink = z.infer<typeof ExerciseDemoLinkSchema>;
