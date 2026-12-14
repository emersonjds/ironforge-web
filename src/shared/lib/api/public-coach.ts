import {
  type PublicCoachProfile,
  PublicCoachProfileSchema,
} from "@/entities/coach-profile";
import { apiGet } from "./client";

/** Vitrine pública — sem auth (apiGet só anexa o header quando há sessão). */
export function getPublicCoachProfile(
  slug: string,
): Promise<PublicCoachProfile> {
  return apiGet(
    `/coaches/by-slug/${encodeURIComponent(slug)}`,
    PublicCoachProfileSchema,
  );
}
