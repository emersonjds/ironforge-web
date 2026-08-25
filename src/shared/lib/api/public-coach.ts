import { apiGet } from "./client";
import { PublicCoachProfileSchema, type PublicCoachProfile } from "@/entities/coach-profile";

/** Vitrine pública — sem auth (apiGet só anexa o header quando há sessão). */
export function getPublicCoachProfile(slug: string): Promise<PublicCoachProfile> {
  return apiGet(`/coaches/by-slug/${encodeURIComponent(slug)}`, PublicCoachProfileSchema);
}
