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
