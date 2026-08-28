import { apiGet, apiPost, apiPostVoid } from "@/shared/lib/api/client";
import { SessionSchema, SessionUserSchema, type Session, type SessionUser } from "@/shared/lib/auth/session";
import { LoginInputSchema, type LoginInput } from "../schema";

/** POST /auth/login */
export function login(input: LoginInput): Promise<Session> {
  const body = LoginInputSchema.parse(input);
  return apiPost("/auth/login", body, SessionSchema);
}

/** POST /auth/logout — best-effort, a sessão local já cai independente do resultado. */
export function logout(refreshToken: string): Promise<void> {
  return apiPostVoid("/auth/logout", { refreshToken });
}

/** GET /auth/me */
export function getCurrentUser(): Promise<SessionUser> {
  return apiGet("/auth/me", SessionUserSchema);
}

/** POST /auth/refresh — rotaciona o par de tokens. */
export function refreshSession(refreshToken: string): Promise<Session> {
  return apiPost("/auth/refresh", { refreshToken }, SessionSchema);
}

/**
 * POST /auth/forgot-password — responde 202 exista ou não a conta. A tela não
 * pode diferenciar os dois casos, senão desfaz a proteção contra enumeração
 * que o servidor mantém de propósito.
 */
export function requestPasswordReset(email: string): Promise<void> {
  return apiPostVoid("/auth/forgot-password", { email });
}

/** POST /auth/reset-password — uso único, e derruba toda sessão aberta. */
export function resetPassword(token: string, password: string): Promise<void> {
  return apiPostVoid("/auth/reset-password", { token, password });
}
