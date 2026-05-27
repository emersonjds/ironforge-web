import { http, HttpResponse } from "msw";
import { API_BASE } from "@/shared/lib/api/client";
import type { Video } from "@/entities/video";

const unauthorized = (request: Request) => !request.headers.get("Authorization");

export function devVideos(): Video[] {
  const base = { coachId: "coach_1", thumbnailUrl: null, hlsUrl: null, gifUrl: null, verifiedBy: null, verifiedAt: null };
  return [
    { id: "vid_1", title: "Agachamento livre — técnica", status: "ready", durationSeconds: 48, performerGender: "male", createdAt: "2026-05-18T09:00:00.000Z", ...base },
    { id: "vid_2", title: "Levantamento terra — setup", status: "ready", durationSeconds: 72, performerGender: "female", createdAt: "2026-05-17T09:00:00.000Z", ...base },
    { id: "vid_3", title: "Supino reto — pegada", status: "processing", durationSeconds: null, performerGender: "all", createdAt: "2026-05-19T09:00:00.000Z", ...base },
    { id: "vid_4", title: "Remada curvada — dorsal", status: "ready", durationSeconds: 55, performerGender: "male", createdAt: "2026-05-16T09:00:00.000Z", ...base },
    { id: "vid_5", title: "Desenvolvimento militar", status: "error", durationSeconds: null, performerGender: "female", createdAt: "2026-05-15T09:00:00.000Z", ...base },
  ];
}

export const videoHandlers = [
  http.get(`${API_BASE}/coach/videos`, ({ request }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    return HttpResponse.json({ items: devVideos() });
  }),
];
