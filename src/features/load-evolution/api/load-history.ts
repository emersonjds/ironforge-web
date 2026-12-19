"use client";

import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { apiGet } from "@/shared/lib/api/client";

export const LoadHistoryEntrySchema = z.object({
  id: z.string(),
  athleteId: z.string(),
  exerciseId: z.string(),
  sessionId: z.string(),
  setLogId: z.string(),
  weight: z.number(),
  reps: z.number().int(),
  rir: z.number().int().nullable(),
  setType: z.enum(["warmup", "working", "backoff", "dropset", "myorep"]),
  performedAt: z.string(),
});
export type LoadHistoryEntry = z.infer<typeof LoadHistoryEntrySchema>;

export const PersonalRecordSchema = z.object({
  exerciseId: z.string(),
  weight: z.number(),
  reps: z.number().int(),
  performedAt: z.string(),
});
export type PersonalRecord = z.infer<typeof PersonalRecordSchema>;

/** GET /load-history — working sets of one exercise, warmups excluded. */
export function getLoadHistory(athleteId: string, exerciseId: string) {
  const params = new URLSearchParams({ athleteId, exerciseId, limit: "200" });
  return apiGet(
    `/load-history?${params.toString()}`,
    z.array(LoadHistoryEntrySchema),
  );
}

/** GET /load-history/personal-records — one record per exercise trained. */
export function getPersonalRecords(athleteId: string) {
  return apiGet(
    `/load-history/personal-records?${new URLSearchParams({ athleteId }).toString()}`,
    z.array(PersonalRecordSchema),
  );
}

export function usePersonalRecords(athleteId: string) {
  return useQuery({
    queryKey: ["coach", "load-history", athleteId, "personal-records"],
    queryFn: () => getPersonalRecords(athleteId),
    enabled: athleteId !== "",
  });
}

export function useLoadHistory(athleteId: string, exerciseId: string) {
  return useQuery({
    queryKey: ["coach", "load-history", athleteId, exerciseId],
    queryFn: () => getLoadHistory(athleteId, exerciseId),
    enabled: athleteId !== "" && exerciseId !== "",
  });
}
