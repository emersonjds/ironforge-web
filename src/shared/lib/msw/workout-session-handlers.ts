import { HttpResponse, http } from "msw";
import type { WorkoutSession, WorkoutSet } from "@/entities/workout-session";
import { API_BASE } from "@/shared/lib/api/client";

const ATHLETE_WITH_HISTORY = "ath_1";
const ATHLETE_INACTIVE = "ath_inactive";

/** O aluno suspenso ou de outro personal: a API responde 404, nunca 403. */
const ATHLETE_OUT_OF_REACH = "ath_outsider";

function errorBody(code: string, message: string) {
  return { error: { code, message, details: {} } };
}

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

/** Timestamp relativo a agora, independente da data em que os testes rodam. */
function ago(ms: number): string {
  return new Date(Date.now() - ms).toISOString();
}

function makeSet(over: Partial<WorkoutSet> = {}): WorkoutSet {
  return {
    id: "set1",
    sessionId: "s1",
    exerciseId: "ex1",
    planExerciseId: null,
    assignedPlanId: null,
    setIndex: 0,
    type: "working",
    weight: 80,
    reps: 8,
    rir: 2,
    restTakenSeconds: 90,
    completedAt: ago(2 * DAY_MS),
    notes: null,
    editedAt: null,
    originalWeight: null,
    version: 1,
    createdAt: ago(2 * DAY_MS),
    updatedAt: ago(2 * DAY_MS),
    ...over,
  };
}

function makeSession(over: Partial<WorkoutSession> = {}): WorkoutSession {
  return {
    id: "s1",
    athleteId: ATHLETE_WITH_HISTORY,
    assignedPlanId: null,
    planDayId: null,
    startedAt: ago(2 * DAY_MS + HOUR_MS),
    endedAt: ago(2 * DAY_MS),
    bodyweightKg: 83,
    perceivedFatigue: 7,
    notes: null,
    version: 1,
    createdAt: ago(2 * DAY_MS + HOUR_MS),
    updatedAt: ago(2 * DAY_MS),
    ...over,
  };
}

function seedSessions(): WorkoutSession[] {
  return [
    makeSession({
      id: "s1",
      startedAt: ago(2 * DAY_MS + HOUR_MS),
      endedAt: ago(2 * DAY_MS),
      notes: "Treino puxado, mas consegui bater a carga do peito.",
    }),
    makeSession({
      id: "s2",
      athleteId: ATHLETE_WITH_HISTORY,
      startedAt: ago(HOUR_MS),
      endedAt: null,
      notes: null,
      perceivedFatigue: null,
      bodyweightKg: null,
    }),
    makeSession({
      id: "s3",
      athleteId: ATHLETE_INACTIVE,
      startedAt: ago(10 * DAY_MS + HOUR_MS),
      endedAt: ago(10 * DAY_MS),
      notes: null,
    }),
  ];
}

function seedSets(): Record<string, WorkoutSet[]> {
  return {
    s1: [
      makeSet({
        id: "set1",
        sessionId: "s1",
        setIndex: 0,
        weight: 80,
        reps: 8,
        rir: 2,
      }),
      makeSet({
        id: "set2",
        sessionId: "s1",
        setIndex: 1,
        weight: 82.5,
        reps: 6,
        rir: 1,
        notes: "Última série, quase falhando.",
      }),
    ],
    s2: [],
    s3: [
      makeSet({
        id: "set3",
        sessionId: "s3",
        setIndex: 0,
        weight: 60,
        reps: 10,
        rir: 3,
      }),
    ],
  };
}

let sessions = seedSessions();
let sets = seedSets();

export function resetWorkoutSessions(): void {
  sessions = seedSessions();
  sets = seedSets();
}

/** Deixa um aluno sem sessão nenhuma — "nunca treinou" é o estado a cobrir. */
export function clearWorkoutSessions(): void {
  sessions = [];
}

/** Troca o histórico do aluno por `count` sessões antigas (`old_1` a mais recente), para paginar. */
export function seedManySessions(count: number): void {
  sessions = Array.from({ length: count }, (_, index) =>
    makeSession({
      id: `old_${index + 1}`,
      startedAt: ago((index + 1) * DAY_MS),
      endedAt: ago((index + 1) * DAY_MS - HOUR_MS),
    }),
  );
}

const notFound = () =>
  HttpResponse.json(errorBody("ATHLETE_NOT_FOUND", "Athlete not found."), {
    status: 404,
  });

export const workoutSessionHandlers = [
  http.get(`${API_BASE}/sessions`, ({ request }) => {
    const url = new URL(request.url);
    const athleteId = url.searchParams.get("athleteId");
    const limit = Number(url.searchParams.get("limit") ?? 50);
    const offset = Number(url.searchParams.get("offset") ?? 0);
    const from = url.searchParams.get("from") ?? "";
    const to = url.searchParams.get("to") ?? "9999";
    if (athleteId === ATHLETE_OUT_OF_REACH) return notFound();

    const items = sessions
      .filter(
        (session) =>
          session.athleteId === athleteId &&
          session.startedAt >= from &&
          session.startedAt <= to,
      )
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
      .map((session) => ({
        ...session,
        setCount: (sets[session.id] ?? []).length,
      }));

    return HttpResponse.json({
      items: items.slice(offset, offset + limit),
      total: items.length,
      limit,
      offset,
    });
  }),

  http.get(`${API_BASE}/sessions/:id`, ({ params }) => {
    const session = sessions.find((item) => item.id === params.id);
    if (!session) {
      return HttpResponse.json(
        errorBody("SESSION_NOT_FOUND", "Session not found."),
        { status: 404 },
      );
    }

    return HttpResponse.json({ ...session, sets: sets[session.id] ?? [] });
  }),
];
