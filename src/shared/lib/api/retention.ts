import { z } from "zod";
import { apiGet } from "./client";

export const RetentionReasonSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("inactive"), days: z.number().int().nullable() }),
  z.object({
    type: z.literal("load_stalled"),
    exerciseId: z.string(),
    exerciseName: z.string(),
    topWeight: z.number(),
  }),
  z.object({ type: z.literal("plan_ending"), endDate: z.string() }),
]);

export const CoachRetentionSchema = z.object({
  inactiveDays: z.number().int(),
  items: z.array(
    z.object({
      athleteId: z.string(),
      athleteName: z.string(),
      phone: z.string().nullable(),
      lastSessionAt: z.string().nullable(),
      reasons: z.array(RetentionReasonSchema),
    }),
  ),
});

export type RetentionReason = z.infer<typeof RetentionReasonSchema>;
export type CoachRetentionData = z.infer<typeof CoachRetentionSchema>;

/** GET /coaches/me/retention?inactiveDays=&tz= — alunos em risco de abandono. */
export function getCoachRetention(inactiveDays: number, timeZone: string) {
  const params = new URLSearchParams({
    inactiveDays: String(inactiveDays),
    tz: timeZone,
  });
  return apiGet(
    `/coaches/me/retention?${params.toString()}`,
    CoachRetentionSchema,
  );
}
