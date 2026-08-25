import { z } from "zod";

// Réplica do contrato do backend (ironforge-api/src/modules/videos/schema.ts).
// Zod é a fonte; tipos via z.infer<>. performerGender é a segmentação por
// executante, apresentada na UI como silhueta A/B/todos — sem rótulo de gênero.
export const PerformerGenderSchema = z.enum(["male", "female", "all"]);
export const VideoSourceSchema = z.enum(["upload", "youtube"]);
export const VideoStatusSchema = z.enum(["pending", "processing", "ready", "error"]);
export type PerformerGender = z.infer<typeof PerformerGenderSchema>;
export type VideoSource = z.infer<typeof VideoSourceSchema>;
export type VideoStatus = z.infer<typeof VideoStatusSchema>;

export const VideoSchema = z.object({
  id: z.string(),
  coachId: z.string().nullable(),
  source: VideoSourceSchema,
  title: z.string(),
  status: VideoStatusSchema,
  errorReason: z.string().nullable(),
  youtubeVideoId: z.string().nullable(),
  durationSeconds: z.number().int().nullable(),
  thumbnailUrl: z.string().nullable(),
  performerGender: PerformerGenderSchema,
  verifiedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type Video = z.infer<typeof VideoSchema>;

// União discriminada — nunca montar URL de vídeo no cliente, só consumir o
// que a API resolveu (youtube embutido, arquivo com URL assinada, ou motivo
// de indisponibilidade).
export const PlaybackSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("youtube"),
    youtubeVideoId: z.string(),
    watchUrl: z.string().url(),
    embedUrl: z.string().url(),
    thumbnailUrl: z.string().url(),
  }),
  z.object({
    kind: z.literal("file"),
    url: z.string().url(),
    expiresAt: z.string().datetime(),
    thumbnailUrl: z.string().nullable(),
  }),
  z.object({ kind: z.literal("unavailable"), reason: z.string() }),
]);
export type Playback = z.infer<typeof PlaybackSchema>;

export const VideoWithPlaybackSchema = VideoSchema.extend({ playback: PlaybackSchema });
export type VideoWithPlayback = z.infer<typeof VideoWithPlaybackSchema>;

export const VideoListResponseSchema = z.object({
  items: z.array(VideoSchema),
  total: z.number().int().min(0),
});
export type VideoListResponse = z.infer<typeof VideoListResponseSchema>;

export const VideoFiltersSchema = z.object({
  status: VideoStatusSchema.optional(),
  source: VideoSourceSchema.optional(),
  performerGender: PerformerGenderSchema.optional(),
  search: z.string().min(1).max(80).optional(),
  linkedToExerciseId: z.string().optional(),
  limit: z.number().int().positive().max(200).optional(),
  offset: z.number().int().min(0).optional(),
});
export type VideoFilters = z.infer<typeof VideoFiltersSchema>;

export const CreateYoutubeVideoInputSchema = z.object({
  url: z.string().min(11, "Informe a URL do vídeo no YouTube"),
  title: z.string().min(2, "Título muito curto").max(140),
  performerGender: PerformerGenderSchema.default("all"),
});
export type CreateYoutubeVideoInput = z.infer<typeof CreateYoutubeVideoInputSchema>;

export const CreateVideoUploadInputSchema = z.object({
  title: z.string().min(2, "Título muito curto").max(140),
  contentType: z.string().regex(/^video\/[a-z0-9.+-]+$/i, "Tipo de arquivo não suportado"),
  sizeBytes: z.number().int().positive(),
  performerGender: PerformerGenderSchema.default("all"),
});
export type CreateVideoUploadInput = z.infer<typeof CreateVideoUploadInputSchema>;

export const VideoUploadTicketSchema = z.object({
  videoId: z.string(),
  uploadUrl: z.string().url(),
  storageKey: z.string(),
  expiresAt: z.string().datetime(),
});
export type VideoUploadTicket = z.infer<typeof VideoUploadTicketSchema>;

export const UpdateVideoInputSchema = z
  .object({
    title: z.string().min(2).max(140),
    performerGender: PerformerGenderSchema,
    verified: z.boolean(),
  })
  .partial();
export type UpdateVideoInput = z.infer<typeof UpdateVideoInputSchema>;

// Silhueta A/B/Ambos — nunca a palavra gênero na UI (platform-vision.md §anti-escopo).
export const PERFORMER_LABEL: Record<z.infer<typeof PerformerGenderSchema>, string> = {
  male: "Silhueta A",
  female: "Silhueta B",
  all: "Ambos",
};
export const PERFORMER_LETTER: Record<z.infer<typeof PerformerGenderSchema>, string> = {
  male: "A",
  female: "B",
  all: "A+B",
};
export const VIDEO_STATUS_LABEL: Record<z.infer<typeof VideoStatusSchema>, string> = {
  pending: "Enviando",
  processing: "Processando",
  ready: "Pronto",
  error: "Erro",
};
export const VIDEO_SOURCE_LABEL: Record<z.infer<typeof VideoSourceSchema>, string> = {
  upload: "Arquivo",
  youtube: "YouTube",
};
