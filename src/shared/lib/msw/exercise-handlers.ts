import { http, HttpResponse } from "msw";
import { API_BASE } from "@/shared/lib/api/client";
import type { Exercise } from "@/entities/exercise";

const unauthorized = (request: Request) => !request.headers.get("Authorization");

const NAMED_EXERCISES: Exercise[] = [
  { id: "ex_1", name: "Agachamento livre" },
  { id: "ex_2", name: "Levantamento terra" },
  { id: "ex_3", name: "Supino reto" },
  { id: "ex_4", name: "Remada curvada" },
  { id: "ex_5", name: "Desenvolvimento militar" },
];

/** Catálogo de 46 exercícios — reproduz o cenário real do SPA-127 (mais itens que uma página). */
export function devExercises(): Exercise[] {
  const rest: Exercise[] = Array.from({ length: 41 }, (_, i) => ({
    id: `ex_${NAMED_EXERCISES.length + i + 1}`,
    name: `Exercício variado ${i + 1}`,
  }));
  return [...NAMED_EXERCISES, ...rest];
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

  http.get(`${API_BASE}/exercises/:id`, ({ request, params }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const exercise = devExercises().find((e) => e.id === params.id);
    if (!exercise) {
      return HttpResponse.json(
        { error: { code: "NOT_FOUND", message: "Exercício não encontrado", details: {} } },
        { status: 404 },
      );
    }
    return HttpResponse.json(exercise);
  }),
];
