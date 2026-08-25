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
    const search = new URL(request.url).searchParams.get("search")?.toLowerCase();
    const items = search
      ? devExercises().filter((e) => e.name.toLowerCase().includes(search))
      : devExercises();
    return HttpResponse.json({ items, total: items.length });
  }),
];
