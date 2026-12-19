import { HttpResponse, http } from "msw";
import { API_BASE } from "@/shared/lib/api/client";
import type { CoachRetentionData } from "@/shared/lib/api/retention";

const DAY_MS = 24 * 60 * 60 * 1000;

function devRetention(inactiveDays: number): CoachRetentionData {
  return {
    inactiveDays,
    items: [
      {
        athleteId: "ath_6",
        athleteName: "Fábio Nunes",
        phone: "5511987654321",
        lastSessionAt: new Date(Date.now() - 12 * DAY_MS).toISOString(),
        reasons: [{ type: "inactive", days: 12 }],
      },
      {
        athleteId: "ath_7",
        athleteName: "Gabi Torres",
        phone: null,
        lastSessionAt: null,
        reasons: [{ type: "inactive", days: null }],
      },
      {
        athleteId: "ath_4",
        athleteName: "Diego Martins",
        phone: "5531988887777",
        lastSessionAt: new Date(Date.now() - DAY_MS).toISOString(),
        reasons: [
          {
            type: "load_stalled",
            exerciseId: "ex_1",
            exerciseName: "Supino reto",
            topWeight: 60,
          },
          {
            type: "plan_ending",
            endDate: new Date(Date.now() + 3 * DAY_MS)
              .toISOString()
              .slice(0, 10),
          },
        ],
      },
    ],
  };
}

export const retentionHandlers = [
  http.get(`${API_BASE}/coaches/me/retention`, ({ request }) =>
    HttpResponse.json(
      devRetention(
        Number(new URL(request.url).searchParams.get("inactiveDays") ?? 7),
      ),
    ),
  ),
];
