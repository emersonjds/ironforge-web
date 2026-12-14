import {
  type CoachProfile,
  type CoachProfileInput,
  CoachProfileSchema,
} from "@/entities/coach-profile";
import { apiGet, apiPatch } from "./client";

export function getCoachProfile(): Promise<CoachProfile> {
  return apiGet("/coaches/me", CoachProfileSchema);
}

export function updateCoachProfile(
  input: CoachProfileInput,
): Promise<CoachProfile> {
  return apiPatch("/coaches/me", input, CoachProfileSchema);
}
