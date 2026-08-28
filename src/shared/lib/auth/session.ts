import { z } from "zod";

// Sessão do usuário autenticado, persistida no browser. Guardamos o
// accessToken e o user no localStorage para sobreviver a um reload.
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
  refreshToken: z.string().nullable(),
  user: SessionUserSchema,
});
export type Session = z.infer<typeof SessionSchema>;

// O que persiste no localStorage — sem o refreshToken (ver nota abaixo).
const StoredSessionSchema = SessionSchema.omit({ refreshToken: true });

// Refresh token de 30 dias vive só em memória, nunca em localStorage: reduz o
// que um XSS rouba a um access token de 15 minutos. Recarregar a página perde
// o refresh, então a sessão dura até o access token expirar — em vez de
// derrubar o personal a cada F5.
let refreshTokenMemory: string | null = null;

export function getSession(): Session | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    const parsed = StoredSessionSchema.safeParse(JSON.parse(raw));
    return parsed.success ? { ...parsed.data, refreshToken: refreshTokenMemory } : null;
  } catch {
    return null;
  }
}

export function saveSession(session: Session): void {
  refreshTokenMemory = session.refreshToken;
  window.localStorage.setItem(
    SESSION_KEY,
    JSON.stringify({ accessToken: session.accessToken, user: session.user }),
  );
}

export function clearSession(): void {
  refreshTokenMemory = null;
  window.localStorage.removeItem(SESSION_KEY);
}

export function getAccessToken(): string | undefined {
  return getSession()?.accessToken;
}
