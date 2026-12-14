import {
  ExerciseDemoLinkSchema,
  ExerciseDemoSchema,
  type LinkExerciseDemoInput,
} from "@/entities/exercise-demo";
import {
  type CreateVideoUploadInput,
  type CreateYoutubeVideoInput,
  type UpdateVideoInput,
  type VideoFilters,
  VideoListResponseSchema,
  VideoSchema,
  VideoUploadTicketSchema,
  VideoWithPlaybackSchema,
} from "@/entities/video";
import { apiDelete, apiGet, apiPatch, apiPost } from "./client";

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
  return apiGet(`/videos${toQueryString(filters)}`, VideoListResponseSchema);
}

/** GET /videos/{id} — vídeo com o playback já resolvido pela API. */
export function getVideo(id: string) {
  return apiGet(`/videos/${id}`, VideoWithPlaybackSchema);
}

/** POST /videos/youtube — aceita watch, youtu.be, embed e shorts; fica pronto na hora. */
export function createYoutubeVideo(input: CreateYoutubeVideoInput) {
  return apiPost("/videos/youtube", input, VideoWithPlaybackSchema);
}

/**
 * POST /videos/uploads — reserva o vídeo e devolve a URL assinada. O binário
 * sobe direto para `uploadUrl` (PUT, mesmo Content-Type) sem passar pela API;
 * ver `features/upload-video` para o upload em si.
 */
export function createVideoUpload(input: CreateVideoUploadInput) {
  return apiPost("/videos/uploads", input, VideoUploadTicketSchema);
}

/** POST /videos/{id}/complete — confirma o objeto no storage e marca ready. */
export function completeVideoUpload(videoId: string) {
  return apiPost(`/videos/${videoId}/complete`, {}, VideoWithPlaybackSchema);
}

/** PATCH /videos/{id} — renomear, trocar executante ou marcar como verificado. */
export function updateVideo(id: string, input: UpdateVideoInput) {
  return apiPatch(`/videos/${id}`, input, VideoSchema);
}

/** DELETE /videos/{id} — soft delete, desvincula os demos do vídeo. */
export function deleteVideo(id: string) {
  return apiDelete(`/videos/${id}`);
}

/** GET /exercises/{id}/demos — demos do coach primeiro, depois catálogo da plataforma. */
export function getExerciseDemos(exerciseId: string) {
  return apiGet(`/exercises/${exerciseId}/demos`, ExerciseDemoSchema.array());
}

/** POST /exercises/{id}/demos — promover a principal rebaixa a anterior (regra do backend). */
export function linkExerciseDemo(
  exerciseId: string,
  input: LinkExerciseDemoInput,
) {
  return apiPost(
    `/exercises/${exerciseId}/demos`,
    input,
    ExerciseDemoLinkSchema,
  );
}

/** DELETE /exercises/{id}/demos/{videoId} — desvincula o demo do exercício. */
export function unlinkExerciseDemo(exerciseId: string, videoId: string) {
  return apiDelete(`/exercises/${exerciseId}/demos/${videoId}`);
}
