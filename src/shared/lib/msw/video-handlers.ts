import { delay, HttpResponse, http } from "msw";
import type { ExerciseDemo } from "@/entities/exercise-demo";
import {
  extractYoutubeVideoId,
  type Playback,
  type Video,
  youtubeThumbnailUrl,
} from "@/entities/video";
import { API_BASE } from "@/shared/lib/api/client";

const unauthorized = (request: Request) =>
  !request.headers.get("Authorization");

function apiError(status: number, code: string, message: string) {
  return HttpResponse.json(
    { error: { code, message, details: {} } },
    { status },
  );
}

function nowIso(): string {
  return new Date().toISOString();
}

export function devVideos(): Video[] {
  const base = {
    coachId: "coach_1",
    errorReason: null,
    verifiedAt: null,
    updatedAt: nowIso(),
  };
  return [
    {
      id: "vid_1",
      title: "Agachamento livre — técnica",
      source: "youtube",
      status: "ready",
      youtubeVideoId: "dQw4w9WgXcQ",
      durationSeconds: 48,
      thumbnailUrl: youtubeThumbnailUrl("dQw4w9WgXcQ"),
      performerGender: "male",
      createdAt: "2026-05-18T09:00:00.000Z",
      ...base,
    },
    {
      id: "vid_2",
      title: "Levantamento terra — setup",
      source: "upload",
      status: "ready",
      youtubeVideoId: null,
      durationSeconds: 72,
      thumbnailUrl: null,
      performerGender: "female",
      createdAt: "2026-05-17T09:00:00.000Z",
      ...base,
    },
    {
      id: "vid_3",
      title: "Supino reto — pegada",
      source: "youtube",
      status: "ready",
      youtubeVideoId: "3JZ_D3ELwOQ",
      durationSeconds: null,
      thumbnailUrl: youtubeThumbnailUrl("3JZ_D3ELwOQ"),
      performerGender: "all",
      createdAt: "2026-05-19T09:00:00.000Z",
      ...base,
    },
    // Catálogo da plataforma — coachId null, sem ações de editar/excluir na UI.
    {
      id: "vid_catalog_1",
      title: "Remada curvada com barra",
      source: "youtube",
      status: "ready",
      youtubeVideoId: "9bZkp7q19f0",
      durationSeconds: 65,
      thumbnailUrl: youtubeThumbnailUrl("9bZkp7q19f0"),
      performerGender: "all",
      coachId: null,
      errorReason: null,
      verifiedAt: "2026-04-01T09:00:00.000Z",
      createdAt: "2026-04-01T09:00:00.000Z",
      updatedAt: "2026-04-01T09:00:00.000Z",
    },
  ];
}

let videos: Video[] = devVideos();
let demos: Array<{
  exerciseId: string;
  videoId: string;
  isPrimary: boolean;
  coachNote: string | null;
}> = [];
let storageAvailable = true;
const uploadedVideoIds = new Set<string>();
const storageKeyByVideoId = new Map<string, string>();
let idSeq = 100;

/** Reseta biblioteca, demos e storage para o estado inicial (teardown de teste). */
export function resetVideos(): void {
  videos = devVideos();
  demos = [];
  storageAvailable = true;
  uploadedVideoIds.clear();
  storageKeyByVideoId.clear();
  idSeq = 100;
}

/** Simula o storage indisponível (503 STORAGE_UNAVAILABLE) para os testes. */
export function setStorageAvailable(available: boolean): void {
  storageAvailable = available;
}

function resolvePlayback(video: Video): Playback {
  if (video.source === "youtube" && video.youtubeVideoId) {
    return {
      kind: "youtube",
      youtubeVideoId: video.youtubeVideoId,
      watchUrl: `https://www.youtube.com/watch?v=${video.youtubeVideoId}`,
      embedUrl: `https://www.youtube-nocookie.com/embed/${video.youtubeVideoId}`,
      thumbnailUrl: youtubeThumbnailUrl(video.youtubeVideoId),
    };
  }

  if (video.status !== "ready") {
    return {
      kind: "unavailable",
      reason: video.errorReason ?? `Video is ${video.status}.`,
    };
  }

  return {
    kind: "file",
    url: `https://mock-storage.ironforge.test/${video.id}?signed=1`,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    thumbnailUrl: video.thumbnailUrl,
  };
}

function toDemo(record: {
  exerciseId: string;
  videoId: string;
  isPrimary: boolean;
  coachNote: string | null;
}): ExerciseDemo | null {
  const video = videos.find((v) => v.id === record.videoId);
  if (!video) return null;
  const ownedByCoach = video.coachId === "coach_1";
  return {
    exerciseId: record.exerciseId,
    videoId: record.videoId,
    isPrimary: record.isPrimary,
    coachNote: record.coachNote,
    title: video.title,
    source: video.source,
    performerGender: video.performerGender,
    ownedByCoach,
    coach: ownedByCoach
      ? { id: "coach_1", name: "Você", avatarUrl: null }
      : null,
    playback: resolvePlayback(video),
  };
}

export const videoHandlers = [
  http.get(`${API_BASE}/videos`, ({ request }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });

    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    const source = url.searchParams.get("source");
    const performerGender = url.searchParams.get("performerGender");
    const search = url.searchParams.get("search")?.toLowerCase();
    const linkedToExerciseId = url.searchParams.get("linkedToExerciseId");
    const limit = Number(url.searchParams.get("limit") ?? "50");
    const offset = Number(url.searchParams.get("offset") ?? "0");

    const owner = url.searchParams.get("owner");

    let filtered = videos;
    if (owner)
      filtered = filtered.filter(
        (v) => (owner === "mine") === (v.coachId !== null),
      );
    if (status) filtered = filtered.filter((v) => v.status === status);
    if (source) filtered = filtered.filter((v) => v.source === source);
    if (performerGender)
      filtered = filtered.filter((v) => v.performerGender === performerGender);
    if (search)
      filtered = filtered.filter((v) => v.title.toLowerCase().includes(search));
    if (linkedToExerciseId) {
      const linkedIds = new Set(
        demos
          .filter((d) => d.exerciseId === linkedToExerciseId)
          .map((d) => d.videoId),
      );
      filtered = filtered.filter((v) => linkedIds.has(v.id));
    }

    return HttpResponse.json({
      items: filtered.slice(offset, offset + limit),
      total: filtered.length,
    });
  }),

  http.get(`${API_BASE}/videos/:id`, ({ request, params }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const video = videos.find((v) => v.id === params.id);
    if (!video) return apiError(404, "VIDEO_NOT_FOUND", "Video not found.");
    return HttpResponse.json({ ...video, playback: resolvePlayback(video) });
  }),

  http.post(`${API_BASE}/videos/youtube`, async ({ request }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const body = (await request.json()) as {
      url: string;
      title: string;
      performerGender?: "male" | "female" | "all";
    };

    const youtubeVideoId = extractYoutubeVideoId(body.url);
    if (!youtubeVideoId)
      return apiError(
        400,
        "INVALID_YOUTUBE_URL",
        "Could not read a YouTube id from this URL.",
      );

    const video: Video = {
      id: `vid_${++idSeq}`,
      coachId: "coach_1",
      source: "youtube",
      title: body.title,
      status: "ready",
      errorReason: null,
      youtubeVideoId,
      durationSeconds: null,
      thumbnailUrl: youtubeThumbnailUrl(youtubeVideoId),
      performerGender: body.performerGender ?? "all",
      verifiedAt: null,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    videos = [video, ...videos];

    return HttpResponse.json(
      { ...video, playback: resolvePlayback(video) },
      { status: 201 },
    );
  }),

  http.post(`${API_BASE}/videos/uploads`, async ({ request }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    if (!storageAvailable) {
      return apiError(
        503,
        "STORAGE_UNAVAILABLE",
        "Object storage is not configured on this environment.",
      );
    }

    const body = (await request.json()) as {
      title: string;
      contentType: string;
      sizeBytes: number;
      performerGender?: "male" | "female" | "all";
    };

    const id = `vid_${++idSeq}`;
    const storageKey = `coaches/coach_1/videos/${id}`;
    storageKeyByVideoId.set(id, storageKey);

    const video: Video = {
      id,
      coachId: "coach_1",
      source: "upload",
      title: body.title,
      status: "pending",
      errorReason: null,
      youtubeVideoId: null,
      durationSeconds: null,
      thumbnailUrl: null,
      performerGender: body.performerGender ?? "all",
      verifiedAt: null,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    videos = [video, ...videos];

    return HttpResponse.json(
      {
        videoId: id,
        uploadUrl: `${API_BASE}/mock-storage/${id}`,
        storageKey,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      },
      { status: 201 },
    );
  }),

  // Simula o object storage: PUT direto do binário, fora do contrato da API.
  http.put(`${API_BASE}/mock-storage/:id`, async ({ params }) => {
    await delay(20);
    uploadedVideoIds.add(String(params.id));
    return new HttpResponse(null, { status: 200 });
  }),

  http.post(`${API_BASE}/videos/:id/complete`, ({ request, params }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const id = String(params.id);
    const video = videos.find((v) => v.id === id);
    if (!video) return apiError(404, "VIDEO_NOT_FOUND", "Video not found.");
    if (video.source !== "upload")
      return apiError(
        400,
        "NOT_AN_UPLOAD",
        "This video was not created as an upload.",
      );
    if (!uploadedVideoIds.has(id))
      return apiError(
        409,
        "UPLOAD_NOT_FOUND",
        "No uploaded object found for this video.",
      );

    video.status = "ready";
    video.errorReason = null;
    video.updatedAt = nowIso();

    return HttpResponse.json({ ...video, playback: resolvePlayback(video) });
  }),

  http.patch(`${API_BASE}/videos/:id`, async ({ request, params }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const video = videos.find((v) => v.id === params.id);
    if (!video) return apiError(404, "VIDEO_NOT_FOUND", "Video not found.");

    const body = (await request.json()) as {
      title?: string;
      performerGender?: "male" | "female" | "all";
      verified?: boolean;
    };
    if (body.title !== undefined) video.title = body.title;
    if (body.performerGender !== undefined)
      video.performerGender = body.performerGender;
    if (body.verified !== undefined)
      video.verifiedAt = body.verified ? nowIso() : null;
    video.updatedAt = nowIso();

    return HttpResponse.json(video);
  }),

  http.delete(`${API_BASE}/videos/:id`, ({ request, params }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const idx = videos.findIndex((v) => v.id === params.id);
    if (idx === -1) return apiError(404, "VIDEO_NOT_FOUND", "Video not found.");
    videos = videos.filter((v) => v.id !== params.id);
    demos = demos.filter((d) => d.videoId !== params.id);
    return new HttpResponse(null, { status: 204 });
  }),

  http.get(`${API_BASE}/exercises/:id/demos`, ({ request, params }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const url = new URL(request.url);
    const performerGender = url.searchParams.get("performerGender");

    let matches = demos.filter((d) => d.exerciseId === params.id);
    if (performerGender) {
      matches = matches.filter((d) => {
        const video = videos.find((v) => v.id === d.videoId);
        return video?.performerGender === performerGender;
      });
    }

    const result = matches
      .map(toDemo)
      .filter((d): d is ExerciseDemo => d !== null);
    return HttpResponse.json(result);
  }),

  http.post(`${API_BASE}/exercises/:id/demos`, async ({ request, params }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const exerciseId = String(params.id);
    const body = (await request.json()) as {
      videoId: string;
      isPrimary?: boolean;
      coachNote?: string | null;
    };

    const video = videos.find((v) => v.id === body.videoId);
    if (!video) return apiError(404, "VIDEO_NOT_FOUND", "Video not found.");

    const isPrimary = body.isPrimary ?? false;
    if (isPrimary) {
      demos = demos.map((d) =>
        d.exerciseId === exerciseId ? { ...d, isPrimary: false } : d,
      );
    }

    const record = {
      exerciseId,
      videoId: body.videoId,
      isPrimary,
      coachNote: body.coachNote ?? null,
    };
    const existingIdx = demos.findIndex(
      (d) => d.exerciseId === exerciseId && d.videoId === body.videoId,
    );
    demos =
      existingIdx === -1
        ? [...demos, record]
        : demos.map((d, i) => (i === existingIdx ? record : d));

    return HttpResponse.json(record, { status: 201 });
  }),

  http.delete(
    `${API_BASE}/exercises/:id/demos/:videoId`,
    ({ request, params }) => {
      if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
      const before = demos.length;
      demos = demos.filter(
        (d) => !(d.exerciseId === params.id && d.videoId === params.videoId),
      );
      if (demos.length === before)
        return apiError(404, "DEMO_NOT_FOUND", "Demo link not found.");
      return new HttpResponse(null, { status: 204 });
    },
  ),
];
