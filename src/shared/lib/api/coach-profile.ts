import { apiGet, apiPatch } from "./client";
import {
  CoachProfileSchema,
  type CoachProfile,
  type CoachProfileInput,
} from "@/entities/coach-profile";

export function getCoachProfile(): Promise<CoachProfile> {
  return apiGet("/coaches/me", CoachProfileSchema);
}

export function updateCoachProfile(input: CoachProfileInput): Promise<CoachProfile> {
  return apiPatch("/coaches/me", input, CoachProfileSchema);
}
