import { http, HttpResponse } from "msw";
import { API_BASE } from "@/shared/lib/api/client";
import type { WorkoutSession, WorkoutSet } from "@/entities/workout-session";

const ATHLETE_WITH_HISTORY = "ath_1";
const ATHLETE_INACTIVE = "ath_inactive";

/** O aluno suspenso ou de outro personal: a API responde 404, nunca 403. */
const ATHLETE_OUT_OF_REACH = "ath_outsider";

function errorBody(code: string, message: string) {
  return { error: { code, message, details: {} } };
}

/** Timestamp relativo a agora, independente da data em que os testes rodam. */
function daysAgo(days: number, hour = 7): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - days);
  d.setUTCHours(hour, 0, 0, 0);
  return d.toISOString();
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
    completedAt: daysAgo(2),
    notes: null,
    editedAt: null,
    originalWeight: null,
    version: 1,
    createdAt: daysAgo(2),
    updatedAt: daysAgo(2),
    ...over,
  };
}

function makeSession(over: Partial<WorkoutSession> = {}): WorkoutSession {
  return {
    id: "s1",
    athleteId: ATHLETE_WITH_HISTORY,
    assignedPlanId: null,
    planDayId: null,
    startedAt: daysAgo(2, 7),
    endedAt: daysAgo(2, 8),
    bodyweightKg: 83,
    perceivedFatigue: 7,
    notes: null,
    version: 1,
    createdAt: daysAgo(2, 7),
    updatedAt: daysAgo(2, 8),
    ...over,
  };
}

function seedSessions(): WorkoutSession[] {
  return [
    makeSession({
      id: "s1",
      startedAt: daysAgo(2, 7),
      endedAt: daysAgo(2, 8),
      notes: "Treino puxado, mas consegui bater a carga do peito.",
    }),
    makeSession({
      id: "s2",
      athleteId: ATHLETE_WITH_HISTORY,
      startedAt: daysAgo(0, 6),
      endedAt: null,
      notes: null,
      perceivedFatigue: null,
      bodyweightKg: null,
    }),
    makeSession({
      id: "s3",
      athleteId: ATHLETE_INACTIVE,
      startedAt: daysAgo(10, 7),
      endedAt: daysAgo(10, 8),
      notes: null,
    }),
  ];
}

function seedSets(): Record<string, WorkoutSet[]> {
  return {
    s1: [
      makeSet({ id: "set1", sessionId: "s1", setIndex: 0, weight: 80, reps: 8, rir: 2 }),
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
    s3: [makeSet({ id: "set3", sessionId: "s3", setIndex: 0, weight: 60, reps: 10, rir: 3 })],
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

const notFound = () => HttpResponse.json(errorBody("ATHLETE_NOT_FOUND", "Athlete not found."), { status: 404 });

export const workoutSessionHandlers = [
  http.get(`${API_BASE}/sessions`, ({ request }) => {
    const athleteId = new URL(request.url).searchParams.get("athleteId");
    if (athleteId === ATHLETE_OUT_OF_REACH) return notFound();

    const items = sessions
      .filter((session) => session.athleteId === athleteId)
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt));

    return HttpResponse.json({ items, total: items.length, limit: 20, offset: 0 });
  }),

  http.get(`${API_BASE}/sessions/:id`, ({ params }) => {
    const session = sessions.find((item) => item.id === params.id);
    if (!session) {
      return HttpResponse.json(errorBody("SESSION_NOT_FOUND", "Session not found."), { status: 404 });
    }

    return HttpResponse.json({ ...session, sets: sets[session.id] ?? [] });
  }),
];
