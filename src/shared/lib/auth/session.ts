import { z } from "zod";

// Sessão do usuário autenticado, persistida no browser. Guardamos o par de
// tokens junto do usuário para não precisar de outra chamada após o login.
const SESSION_KEY = "ironforge:session";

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

export const SessionSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  user: SessionUserSchema,
});
export type Session = z.infer<typeof SessionSchema>;

export function getSession(): Session | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    const parsed = SessionSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function saveSession(session: Session): void {
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  window.localStorage.removeItem(SESSION_KEY);
}

export function getAccessToken(): string | undefined {
  return getSession()?.accessToken;
}
