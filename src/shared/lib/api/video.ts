import {
  VideoListResponseSchema,
  VideoWithPlaybackSchema,
  VideoSchema,
  VideoUploadTicketSchema,
  type VideoFilters,
  type CreateYoutubeVideoInput,
  type CreateVideoUploadInput,
  type UpdateVideoInput,
} from "@/entities/video";
import {
  ExerciseDemoSchema,
  ExerciseDemoLinkSchema,
  type LinkExerciseDemoInput,
} from "@/entities/exercise-demo";
import { apiGet, apiPost, apiPatch, apiDelete } from "./client";

// TODO(auth): token virá da sessão do coach quando o backend existir.
const TOKEN = "dev-coach";

function toQueryString(filters: VideoFilters): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined) params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

/** GET /videos — biblioteca do coach (filtros de status/origem/executante/busca). */
export function getVideos(filters: VideoFilters = {}) {
  return apiGet(`/videos${toQueryString(filters)}`, VideoListResponseSchema, { token: TOKEN });
}

/** GET /videos/{id} — vídeo com o playback já resolvido pela API. */
export function getVideo(id: string) {
  return apiGet(`/videos/${id}`, VideoWithPlaybackSchema, { token: TOKEN });
}

/** POST /videos/youtube — aceita watch, youtu.be, embed e shorts; fica pronto na hora. */
export function createYoutubeVideo(input: CreateYoutubeVideoInput) {
  return apiPost("/videos/youtube", input, VideoWithPlaybackSchema, { token: TOKEN });
}

/**
 * POST /videos/uploads — reserva o vídeo e devolve a URL assinada. O binário
 * sobe direto para `uploadUrl` (PUT, mesmo Content-Type) sem passar pela API;
 * ver `features/upload-video` para o upload em si.
 */
export function createVideoUpload(input: CreateVideoUploadInput) {
  return apiPost("/videos/uploads", input, VideoUploadTicketSchema, { token: TOKEN });
}

/** POST /videos/{id}/complete — confirma o objeto no storage e marca ready. */
export function completeVideoUpload(videoId: string) {
  return apiPost(`/videos/${videoId}/complete`, {}, VideoWithPlaybackSchema, { token: TOKEN });
}

/** PATCH /videos/{id} — renomear, trocar executante ou marcar como verificado. */
export function updateVideo(id: string, input: UpdateVideoInput) {
  return apiPatch(`/videos/${id}`, input, VideoSchema, { token: TOKEN });
}

/** DELETE /videos/{id} — soft delete, desvincula os demos do vídeo. */
export function deleteVideo(id: string) {
  return apiDelete(`/videos/${id}`, { token: TOKEN });
}

/** GET /exercises/{id}/demos — demos do coach primeiro, depois catálogo da plataforma. */
export function getExerciseDemos(exerciseId: string) {
  return apiGet(`/exercises/${exerciseId}/demos`, ExerciseDemoSchema.array(), { token: TOKEN });
}

/** POST /exercises/{id}/demos — promover a principal rebaixa a anterior (regra do backend). */
export function linkExerciseDemo(exerciseId: string, input: LinkExerciseDemoInput) {
  return apiPost(`/exercises/${exerciseId}/demos`, input, ExerciseDemoLinkSchema, { token: TOKEN });
}

/** DELETE /exercises/{id}/demos/{videoId} — desvincula o demo do exercício. */
export function unlinkExerciseDemo(exerciseId: string, videoId: string) {
  return apiDelete(`/exercises/${exerciseId}/demos/${videoId}`, { token: TOKEN });
}
