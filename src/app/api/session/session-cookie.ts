import { type NextRequest, NextResponse } from "next/server";
import type { ApiSession } from "@/entities/session";
import { ApiError } from "@/shared/lib/api/client";

export const REFRESH_COOKIE = "ironforge_refresh";

const REFRESH_TTL_SECONDS = 30 * 24 * 60 * 60;

const cookieFlags = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV !== "development",
  sameSite: "strict" as const,
  path: "/api/session",
});

export const errorResponse = (status: number, code: string, message: string) =>
  NextResponse.json({ error: { code, message, details: {} } }, { status });

const panelOrigin = (): string | undefined =>
  process.env.PANEL_ORIGIN ??
  (process.env.NODE_ENV === "development"
    ? "http://localhost:3000"
    : undefined);

export const isSameOrigin = (request: NextRequest): boolean => {
  const origin = request.headers.get("origin");
  const allowed = panelOrigin();
  return Boolean(
    origin &&
      allowed &&
      URL.canParse(allowed) &&
      origin === new URL(allowed).origin,
  );
};

export const clientIp = (request: NextRequest): string | undefined => {
  const hops = Number(process.env.PANEL_TRUSTED_PROXY_HOPS ?? 0);
  const entries =
    request.headers
      .get("x-forwarded-for")
      ?.split(",")
      .map((entry) => entry.trim()) ?? [];
  if (!Number.isInteger(hops) || hops < 1 || entries.length < hops)
    return undefined;
  return entries[entries.length - hops] || undefined;
};

export const forbidden = () =>
  errorResponse(403, "FORBIDDEN", "Origem não permitida");

export const badRequest = () =>
  errorResponse(400, "VALIDATION_ERROR", "Dados inválidos");

export const unauthorized = () =>
  errorResponse(401, "UNAUTHORIZED", "Não autenticado");

export const clearRefreshCookie = (response: NextResponse): NextResponse => {
  response.cookies.set(REFRESH_COOKIE, "", { ...cookieFlags(), maxAge: 0 });
  return response;
};

export const sessionResponse = (session: ApiSession): NextResponse => {
  const response = NextResponse.json({
    accessToken: session.accessToken,
    user: session.user,
  });
  if (!session.refreshToken) return clearRefreshCookie(response);
  response.cookies.set(REFRESH_COOKIE, session.refreshToken, {
    ...cookieFlags(),
    maxAge: REFRESH_TTL_SECONDS,
  });
  return response;
};

export const upstreamError = (error: unknown): NextResponse =>
  error instanceof ApiError
    ? errorResponse(
        error.status,
        error.code ?? "UPSTREAM_ERROR",
        "Falha na sessão",
      )
    : errorResponse(502, "UPSTREAM_UNAVAILABLE", "Serviço indisponível");
