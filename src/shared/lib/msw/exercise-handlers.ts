import { HttpResponse, http } from "msw";
import { type Exercise, ExerciseInputSchema } from "@/entities/exercise";
import { API_BASE } from "@/shared/lib/api/client";
import { TEST_SESSION } from "./auth-handlers";

const unauthorized = (request: Request) =>
  !request.headers.get("Authorization");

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
  return [...NAMED_EXERCISES, ...rest].map((exercise) => ({
    ...exercise,
    ownerCoachId: null,
  }));
}

let exercises = devExercises();
let nextId = 1;

export function resetExercises(): void {
  exercises = devExercises();
  nextId = 1;
}

const notFound = () =>
  HttpResponse.json(
    {
      error: {
        code: "NOT_FOUND",
        message: "Exercício não encontrado",
        details: {},
      },
    },
    { status: 404 },
  );

const baseNotFound = (baseExerciseId: string | null | undefined) =>
  !!baseExerciseId &&
  !exercises.some(
    (e) =>
      e.id === baseExerciseId &&
      (!e.ownerCoachId || e.ownerCoachId === TEST_SESSION.user.id),
  );

const baseNotFoundResponse = () =>
  HttpResponse.json(
    {
      error: {
        code: "BASE_EXERCISE_NOT_FOUND",
        message: "Exercício base não encontrado",
        details: {},
      },
    },
    { status: 404 },
  );

const ownedBy = (id: unknown) =>
  exercises.find(
    (exercise) =>
      exercise.id === id && exercise.ownerCoachId === TEST_SESSION.user.id,
  );

export const exerciseHandlers = [
  http.get(`${API_BASE}/exercises`, ({ request }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const url = new URL(request.url);
    const search = url.searchParams.get("search")?.toLowerCase();
    const limit = Number(url.searchParams.get("limit") ?? "50");
    const offset = Number(url.searchParams.get("offset") ?? "0");
    const owner = url.searchParams.get("owner");
    const baseExerciseId = url.searchParams.get("baseExerciseId");
    const matches = exercises.filter(
      (e) =>
        (!search || e.name.toLowerCase().includes(search)) &&
        (owner !== "mine" || e.ownerCoachId === TEST_SESSION.user.id) &&
        (owner !== "catalog" || !e.ownerCoachId) &&
        (!baseExerciseId || e.baseExerciseId === baseExerciseId),
    );
    return HttpResponse.json({
      items: matches.slice(offset, offset + limit).map((exercise) => ({
        ...exercise,
        variationCount: exercises.filter(
          (candidate) => candidate.baseExerciseId === exercise.id,
        ).length,
        baseName:
          exercises.find(
            (candidate) => candidate.id === exercise.baseExerciseId,
          )?.name ?? null,
      })),
      total: matches.length,
      limit,
      offset,
    });
  }),

  http.get(`${API_BASE}/exercises/:id`, ({ request, params }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const exercise = exercises.find((e) => e.id === params.id);
    return exercise ? HttpResponse.json(exercise) : notFound();
  }),

  http.post(`${API_BASE}/exercises`, async ({ request }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const input = ExerciseInputSchema.parse(await request.json());
    if (baseNotFound(input.baseExerciseId)) return baseNotFoundResponse();
    const created: Exercise = {
      id: `own_${nextId++}`,
      ...input,
      ownerCoachId: TEST_SESSION.user.id,
    };
    exercises = [created, ...exercises];
    return HttpResponse.json(created, { status: 201 });
  }),

  http.patch(`${API_BASE}/exercises/:id`, async ({ request, params }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const current = ownedBy(params.id);
    if (!current) return notFound();
    const input = ExerciseInputSchema.parse(await request.json());
    if (baseNotFound(input.baseExerciseId)) return baseNotFoundResponse();
    const updated: Exercise = { ...current, ...input };
    exercises = exercises.map((exercise) =>
      exercise.id === updated.id ? updated : exercise,
    );
    return HttpResponse.json(updated);
  }),

  http.delete(`${API_BASE}/exercises/:id`, ({ request, params }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    if (!ownedBy(params.id)) return notFound();
    exercises = exercises.filter((exercise) => exercise.id !== params.id);
    return new HttpResponse(null, { status: 204 });
  }),
];
