import { HttpResponse, http } from "msw";
import { API_BASE } from "@/shared/lib/api/client";
import type { CoachDashboardData } from "@/shared/lib/api/dashboard";

const DAY_MS = 24 * 60 * 60 * 1000;

function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * DAY_MS);
}

function devDashboard(): CoachDashboardData {
  return {
    today: { sessionsCompleted: 5, athletesTrained: 4 },
    week: { activeAthletes: 14, athletesTrained: 10, adherenceRate: 0.71 },
    plansEnding: [
      {
        assignmentId: "asg_dev_1",
        athleteId: "ath_4",
        athleteName: "Diego Martins",
        planName: "Hipertrofia A/B/C",
        endDate: daysFromNow(3).toISOString().slice(0, 10),
      },
      {
        assignmentId: "asg_dev_2",
        athleteId: "ath_5",
        athleteName: "Elisa Rocha",
        planName: "Força 5x5",
        endDate: daysFromNow(11).toISOString().slice(0, 10),
      },
    ],
    attention: {
      painFlags: [],
      inactiveAthletes: [
        {
          athleteId: "ath_6",
          athleteName: "Fábio Nunes",
          lastSessionAt: daysFromNow(-12).toISOString(),
        },
        { athleteId: "ath_7", athleteName: "Gabi Torres", lastSessionAt: null },
      ],
    },
  };
}

export const dashboardHandlers = [
  http.get(`${API_BASE}/coaches/me/dashboard`, () =>
    HttpResponse.json(devDashboard()),
  ),
];
