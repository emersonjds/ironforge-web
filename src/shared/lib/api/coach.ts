import { AthletePageSchema, type AthletePage } from "@/entities/athlete";
import { apiGet } from "./client";

/** GET /coach/athletes — lista paginada por cursor, escopada ao tenant (coach). */
export function getCoachAthletes(
  params: { cursor?: string; token: string } = { token: "" },
): Promise<AthletePage> {
  const qs = params.cursor ? `?cursor=${encodeURIComponent(params.cursor)}` : "";
  return apiGet(`/coach/athletes${qs}`, AthletePageSchema, { token: params.token });
}
