import { z } from "zod";

// Réplica de docs/data-model.md (VideoSchema). performerGender substitui o
// "A/B/todos" hardcoded antigo. Zod é a fonte; tipos via z.infer<>.
export const PerformerGenderSchema = z.enum(["male", "female", "all"]);
export const VideoStatusSchema = z.enum(["pending", "processing", "ready", "error"]);

export const VideoSchema = z.object({
  id: z.string(),
  coachId: z.string(),
  title: z.string(),
  status: VideoStatusSchema,
  durationSeconds: z.number().int().positive().nullable(),
  thumbnailUrl: z.string().url().nullable(),
  hlsUrl: z.string().url().nullable(),
  gifUrl: z.string().url().nullable(),
  performerGender: PerformerGenderSchema.default("all"),
  verifiedBy: z.string().nullable().default(null),
  verifiedAt: z.string().datetime().nullable().default(null),
  createdAt: z.string().datetime(),
});
export type Video = z.infer<typeof VideoSchema>;

export const VideoListSchema = z.object({ items: z.array(VideoSchema) });
export type VideoList = z.infer<typeof VideoListSchema>;

export const PERFORMER_LABEL: Record<z.infer<typeof PerformerGenderSchema>, string> = {
  male: "Masculino",
  female: "Feminino",
  all: "Universal",
};
export const VIDEO_STATUS_LABEL: Record<z.infer<typeof VideoStatusSchema>, string> = {
  pending: "Na fila",
  processing: "Processando",
  ready: "Pronto",
  error: "Erro",
};
