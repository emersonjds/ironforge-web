import { http, HttpResponse } from "msw";
import { API_BASE } from "@/shared/lib/api/client";
import type { Exercise } from "@/entities/exercise";

const unauthorized = (request: Request) => !request.headers.get("Authorization");

export function devExercises(): Exercise[] {
  return [
    { id: "ex_1", name: "Agachamento livre" },
    { id: "ex_2", name: "Levantamento terra" },
    { id: "ex_3", name: "Supino reto" },
    { id: "ex_4", name: "Remada curvada" },
    { id: "ex_5", name: "Desenvolvimento militar" },
  ];
}

export const exerciseHandlers = [
  http.get(`${API_BASE}/exercises`, ({ request }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const url = new URL(request.url);
    const search = url.searchParams.get("search")?.toLowerCase();
    const limit = Number(url.searchParams.get("limit") ?? "50");
    const offset = Number(url.searchParams.get("offset") ?? "0");
    const matches = search
      ? devExercises().filter((e) => e.name.toLowerCase().includes(search))
      : devExercises();
    return HttpResponse.json({ items: matches.slice(offset, offset + limit), total: matches.length, limit, offset });
  }),
];
