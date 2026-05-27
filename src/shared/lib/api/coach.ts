import { AthletePageSchema, type AthletePage } from "@/entities/athlete";
import { CoachProfileSchema, type CoachProfile, type CoachProfileInput } from "@/entities/coach-profile";
import { InvitationSchema, type Invitation, type InvitationInput } from "@/entities/invitation";
import { apiGet, apiPost, apiPut } from "./client";

/** GET /coach/athletes — lista paginada por cursor, escopada ao tenant (coach). */
export function getCoachAthletes(
  params: { cursor?: string; token: string } = { token: "" },
): Promise<AthletePage> {
  const qs = params.cursor ? `?cursor=${encodeURIComponent(params.cursor)}` : "";
  return apiGet(`/coach/athletes${qs}`, AthletePageSchema, { token: params.token });
}

const PROFILE_TOKEN = "dev-coach";

/** GET /coach/profile — perfil público do coach. */
export function getCoachProfile(): Promise<CoachProfile> {
  return apiGet("/coach/profile", CoachProfileSchema, { token: PROFILE_TOKEN });
}

/** PUT /coach/profile — atualiza o perfil (mock ecoa o input). */
export function updateCoachProfile(input: CoachProfileInput): Promise<CoachProfile> {
  return apiPut("/coach/profile", input, CoachProfileSchema, { token: PROFILE_TOKEN });
}

/** POST /coach/invitations — cria um convite (link ou e-mail). */
export function createInvitation(input: InvitationInput): Promise<Invitation> {
  return apiPost("/coach/invitations", input, InvitationSchema, { token: "dev-coach" });
}
