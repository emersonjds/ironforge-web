import { HttpResponse, http } from "msw";
import { API_BASE } from "@/shared/lib/api/client";

const ATHLETE_WITH_HISTORY = "ath_1";

function set(
  exerciseId: string,
  sessionId: string,
  weight: number,
  reps: number,
  performedAt: string,
) {
  return {
    id: `lh_${sessionId}_${exerciseId}_${weight}_${reps}`,
    athleteId: ATHLETE_WITH_HISTORY,
    exerciseId,
    sessionId,
    setLogId: `set_${sessionId}_${exerciseId}_${weight}_${reps}`,
    weight,
    reps,
    rir: 2,
    setType: "working" as const,
    performedAt,
  };
}

const HISTORY = [
  set("ex_1", "s_load_1", 100, 5, "2026-12-01T12:00:00.000Z"),
  set("ex_1", "s_load_1", 100, 6, "2026-12-01T12:05:00.000Z"),
  set("ex_3", "s_load_1", 80, 8, "2026-12-01T12:20:00.000Z"),
  set("ex_3", "s_load_1", 80, 6, "2026-12-01T12:25:00.000Z"),
  set("ex_3", "s_load_2", 82.5, 6, "2026-12-05T12:00:00.000Z"),
  set("ex_1", "s_load_3", 105, 5, "2026-12-07T12:00:00.000Z"),
  set("ex_1", "s_load_3", 100, 8, "2026-12-07T12:05:00.000Z"),
  set("ex_1", "s_load_4", 110, 3, "2026-12-10T12:00:00.000Z"),
];

const PERSONAL_RECORDS = [
  {
    exerciseId: "ex_3",
    weight: 82.5,
    reps: 6,
    performedAt: "2026-12-05T12:00:00.000Z",
  },
  {
    exerciseId: "ex_1",
    weight: 110,
    reps: 3,
    performedAt: "2026-12-10T12:00:00.000Z",
  },
];

export const loadHistoryHandlers = [
  http.get(`${API_BASE}/load-history/personal-records`, ({ request }) => {
    const athleteId = new URL(request.url).searchParams.get("athleteId");
    return HttpResponse.json(
      athleteId === ATHLETE_WITH_HISTORY ? PERSONAL_RECORDS : [],
    );
  }),
  http.get(`${API_BASE}/load-history`, ({ request }) => {
    const params = new URL(request.url).searchParams;
    return HttpResponse.json(
      HISTORY.filter(
        (entry) =>
          entry.athleteId === params.get("athleteId") &&
          entry.exerciseId === params.get("exerciseId"),
      ),
    );
  }),
];
