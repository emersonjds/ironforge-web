import {
  AthleteSchema,
  AthleteListSchema,
  AthleteUpdateInputSchema,
  type Athlete,
  type AthleteStatus,
  type AthleteUpdateInput,
} from "@/entities/athlete";
import { apiGet, apiPatch, apiDelete } from "./client";

export function getAthletes(status?: AthleteStatus): Promise<Athlete[]> {
  const query = status ? `?status=${status}` : "";
  return apiGet(`/athletes${query}`, AthleteListSchema);
}

export function getAthlete(id: string): Promise<Athlete> {
  return apiGet(`/athletes/${id}`, AthleteSchema);
}

export function updateAthlete(id: string, input: AthleteUpdateInput): Promise<Athlete> {
  return apiPatch(`/athletes/${id}`, AthleteUpdateInputSchema.parse(input), AthleteSchema);
}

export function deleteAthlete(id: string): Promise<void> {
  return apiDelete(`/athletes/${id}`);
}
