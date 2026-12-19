import { z } from "zod";
import { apiGet } from "./client";

export const CoachDashboardSchema = z.object({
  today: z.object({
    sessionsCompleted: z.number().int(),
    athletesTrained: z.number().int(),
  }),
  week: z.object({
    activeAthletes: z.number().int(),
    athletesTrained: z.number().int(),
    adherenceRate: z.number().min(0).max(1),
  }),
  plansEnding: z.array(
    z.object({
      assignmentId: z.string(),
      athleteId: z.string(),
      athleteName: z.string(),
      planName: z.string(),
      endDate: z.string(),
    }),
  ),
  attention: z.object({
    painFlags: z.array(
      z.object({
        sessionId: z.string(),
        athleteId: z.string(),
        athleteName: z.string(),
        endedAt: z.string(),
        note: z.string().nullable(),
      }),
    ),
    inactiveAthletes: z.array(
      z.object({
        athleteId: z.string(),
        athleteName: z.string(),
        lastSessionAt: z.string().nullable(),
      }),
    ),
  }),
});

export type CoachDashboardData = z.infer<typeof CoachDashboardSchema>;

/** GET /coaches/me/dashboard?tz= — KPIs de treino do personal no fuso dele. */
export function getCoachDashboard(timeZone: string) {
  return apiGet(
    `/coaches/me/dashboard?${new URLSearchParams({ tz: timeZone }).toString()}`,
    CoachDashboardSchema,
  );
}
