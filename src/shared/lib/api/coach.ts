import { z } from "zod";
import { AthleteListItemSchema, AthletePageSchema, type AthletePage } from "@/entities/athlete";
import {
  CoachProfileSchema,
  PublicCoachProfileSchema,
  type CoachProfile,
  type CoachProfileInput,
  type PublicCoachProfile,
} from "@/entities/coach-profile";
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

/** GET /public/coaches/:slug — vitrine pública (sem auth). 404 se slug inexistente. */
export function getPublicCoachProfile(slug: string): Promise<PublicCoachProfile> {
  return apiGet(`/public/coaches/${encodeURIComponent(slug)}`, PublicCoachProfileSchema);
}

/** POST /coach/invitations — cria um convite (link ou e-mail). */
export function createInvitation(input: InvitationInput): Promise<Invitation> {
  return apiPost("/coach/invitations", input, InvitationSchema, { token: "dev-coach" });
}

// ── Response schemas para as novas mutations ────────────────────────────────

const AssignPlanResponseSchema = z.object({
  ok: z.boolean(),
  athlete: AthleteListItemSchema,
});
export type AssignPlanResponse = z.infer<typeof AssignPlanResponseSchema>;

const ResendInviteResponseSchema = z.object({
  resentAt: z.string(),
  email: z.string().nullable(),
});
export type ResendInviteResponse = z.infer<typeof ResendInviteResponseSchema>;

export interface AssignPlanInput {
  templateId: string;
  startDate: string;
}

/**
 * POST /coach/athletes/:athleteId/assign-plan
 * Cria snapshot de plano (ou troca o ativo, arquivando o anterior).
 */
export function assignPlan(
  athleteId: string,
  input: AssignPlanInput,
): Promise<AssignPlanResponse> {
  return apiPost(
    `/coach/athletes/${athleteId}/assign-plan`,
    input,
    AssignPlanResponseSchema,
    { token: "dev-coach" },
  );
}

/**
 * POST /coach/athletes/:athleteId/resend-invite
 * Reenvia o convite para o aluno pendente.
 */
export function resendInvite(athleteId: string): Promise<ResendInviteResponse> {
  return apiPost(
    `/coach/athletes/${athleteId}/resend-invite`,
    {},
    ResendInviteResponseSchema,
    { token: "dev-coach" },
  );
}

// ── Response schema compartilhado para suspend / reactivate / terminate ───────

const AthleteStatusResponseSchema = z.object({
  ok: z.boolean(),
  athlete: AthleteListItemSchema,
});
export type AthleteStatusResponse = z.infer<typeof AthleteStatusResponseSchema>;

/**
 * POST /coach/athletes/:athleteId/suspend
 * Suspende o acesso do aluno ao app (ex: inadimplência). Reversível.
 */
export function suspendAthlete(athleteId: string): Promise<AthleteStatusResponse> {
  return apiPost(
    `/coach/athletes/${athleteId}/suspend`,
    {},
    AthleteStatusResponseSchema,
    { token: "dev-coach" },
  );
}

/**
 * POST /coach/athletes/:athleteId/reactivate
 * Reativa o aluno suspenso, restaurando acesso total ao app.
 */
export function reactivateAthlete(athleteId: string): Promise<AthleteStatusResponse> {
  return apiPost(
    `/coach/athletes/${athleteId}/reactivate`,
    {},
    AthleteStatusResponseSchema,
    { token: "dev-coach" },
  );
}

/**
 * POST /coach/athletes/:athleteId/terminate
 * Encerra o acompanhamento permanentemente (soft-delete; aluno mantém histórico).
 */
export function terminateAthlete(athleteId: string): Promise<AthleteStatusResponse> {
  return apiPost(
    `/coach/athletes/${athleteId}/terminate`,
    {},
    AthleteStatusResponseSchema,
    { token: "dev-coach" },
  );
}
