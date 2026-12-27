import {
  apiGet,
  apiPost,
  apiPostVoid,
  REFRESH_TIMEOUT_MS,
  sessionPost,
  sessionPostVoid,
} from "@/shared/lib/api/client";
import {
  type ApiSession,
  ApiSessionSchema,
  type Session,
  SessionSchema,
  type SessionUser,
  SessionUserSchema,
} from "@/shared/lib/auth/session";
import {
  type CoachSignUpInput,
  CoachSignUpInputSchema,
  type LoginInput,
  LoginInputSchema,
} from "../schema";

const forwardedFor = (clientIp?: string) => ({
  signal: AbortSignal.timeout(REFRESH_TIMEOUT_MS),
  ...(clientIp ? { headers: { "X-Forwarded-For": clientIp } } : {}),
});

/** POST /auth/login, server side only: the answer carries the refresh token. */
export function login(
  input: LoginInput,
  clientIp?: string,
): Promise<ApiSession> {
  const body = LoginInputSchema.parse(input);
  return apiPost("/auth/login", body, ApiSessionSchema, forwardedFor(clientIp));
}

/** POST /auth/register, server side only: the answer carries the refresh token. */
export function registerCoach(
  input: CoachSignUpInput,
  clientIp?: string,
): Promise<ApiSession> {
  return apiPost(
    "/auth/register",
    { ...CoachSignUpInputSchema.parse(input), profile: "coach" },
    ApiSessionSchema,
    forwardedFor(clientIp),
  );
}

/** POST /auth/logout — best-effort, a sessão local já cai independente do resultado. */
export function logout(refreshToken: string, clientIp?: string): Promise<void> {
  return apiPostVoid("/auth/logout", { refreshToken }, forwardedFor(clientIp));
}

/** GET /auth/me */
export function getCurrentUser(): Promise<SessionUser> {
  return apiGet("/auth/me", SessionUserSchema);
}

/** POST /auth/refresh, server side only — rotaciona o par de tokens. */
export function refreshSession(
  refreshToken: string,
  clientIp?: string,
): Promise<ApiSession> {
  return apiPost(
    "/auth/refresh",
    { refreshToken },
    ApiSessionSchema,
    forwardedFor(clientIp),
  );
}

/** Browser sign-in through the panel, which keeps the refresh token in an HttpOnly cookie. */
export function signIn(input: LoginInput): Promise<Session> {
  return sessionPost("/login", LoginInputSchema.parse(input), SessionSchema);
}

/** Browser sign-up through the panel; the new account comes back signed in. */
export function signUpCoach(input: CoachSignUpInput): Promise<Session> {
  return sessionPost(
    "/register",
    CoachSignUpInputSchema.parse(input),
    SessionSchema,
  );
}

/** Renews the access token from the refresh cookie; 401 when there is no session to restore. */
export function restoreSession(): Promise<Session> {
  return sessionPost("/refresh", {}, SessionSchema);
}

/** Revokes the refresh token and clears the cookie. */
export function endSession(): Promise<void> {
  return sessionPostVoid("/logout");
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
