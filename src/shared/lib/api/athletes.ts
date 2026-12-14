import {
  type Athlete,
  type AthleteFilters,
  type AthletePage,
  AthletePageSchema,
  AthleteSchema,
  type AthleteUpdateInput,
  AthleteUpdateInputSchema,
} from "@/entities/athlete";
import { apiDelete, apiGet, apiPatch } from "./client";

export function getAthletes(
  filters: AthleteFilters = {},
): Promise<AthletePage> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    for (const item of [value].flat()) {
      if (item !== undefined && item !== "") params.append(key, String(item));
    }
  }
  const qs = params.toString();
  return apiGet(`/athletes${qs ? `?${qs}` : ""}`, AthletePageSchema);
}

export function getAthlete(id: string): Promise<Athlete> {
  return apiGet(`/athletes/${id}`, AthleteSchema);
}

export function updateAthlete(
  id: string,
  input: AthleteUpdateInput,
): Promise<Athlete> {
  return apiPatch(
    `/athletes/${id}`,
    AthleteUpdateInputSchema.parse(input),
    AthleteSchema,
  );
}

export function deleteAthlete(id: string): Promise<void> {
  return apiDelete(`/athletes/${id}`);
}
