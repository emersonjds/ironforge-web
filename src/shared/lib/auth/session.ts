import { z } from "zod";

const LEGACY_SESSION_KEY = "ironforge:session";

export const SessionUserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  displayName: z.string(),
  avatarUrl: z.string().nullable(),
  coachId: z.string().nullable(),
  athleteId: z.string().nullable(),
  createdAt: z.string(),
});
export type SessionUser = z.infer<typeof SessionUserSchema>;

/** What the browser holds: the refresh token lives in an HttpOnly cookie set by /api/session/*. */
export const SessionSchema = z.object({
  accessToken: z.string(),
  user: SessionUserSchema,
});
export type Session = z.infer<typeof SessionSchema>;

/** What the API answers on /auth/login and /auth/refresh; only the session route handlers see it. */
export const ApiSessionSchema = SessionSchema.extend({
  refreshToken: z.string().nullable(),
});
export type ApiSession = z.infer<typeof ApiSessionSchema>;

let currentSession: Session | null = null;

export function getSession(): Session | null {
  return currentSession;
}

export function saveSession(session: Session): void {
  currentSession = { accessToken: session.accessToken, user: session.user };
}

export function clearSession(): void {
  currentSession = null;
}

export function clearLegacySession(): void {
  window.localStorage.removeItem(LEGACY_SESSION_KEY);
}

export function getAccessToken(): string | undefined {
  return currentSession?.accessToken;
}
