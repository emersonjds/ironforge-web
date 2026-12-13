import { NextResponse, type NextRequest } from "next/server";
import { ApiError } from "@/shared/lib/api/client";
import type { ApiSession } from "@/entities/session";

export const REFRESH_COOKIE = "ironforge_refresh";

const REFRESH_TTL_SECONDS = 30 * 24 * 60 * 60;

const cookieFlags = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV !== "development",
  sameSite: "strict" as const,
  path: "/api/session",
});

const errorResponse = (status: number, code: string, message: string) =>
  NextResponse.json({ error: { code, message, details: {} } }, { status });

export const isSameOrigin = (request: NextRequest): boolean => {
  const origin = request.headers.get("origin");
  if (!origin || !URL.canParse(origin)) return false;
  return new URL(origin).host === (request.headers.get("host") ?? request.nextUrl.host);
};

export const forbidden = () => errorResponse(403, "FORBIDDEN", "Origem não permitida");

export const badRequest = () => errorResponse(400, "VALIDATION_ERROR", "Dados inválidos");

export const unauthorized = () => errorResponse(401, "UNAUTHORIZED", "Não autenticado");

export const sessionResponse = (session: ApiSession, keepSignedIn = true): NextResponse => {
  const response = NextResponse.json({ accessToken: session.accessToken, user: session.user });
  if (keepSignedIn && session.refreshToken) {
    response.cookies.set(REFRESH_COOKIE, session.refreshToken, { ...cookieFlags(), maxAge: REFRESH_TTL_SECONDS });
  }
  return response;
};

export const clearRefreshCookie = (response: NextResponse): NextResponse => {
  response.cookies.set(REFRESH_COOKIE, "", { ...cookieFlags(), maxAge: 0 });
  return response;
};

export const upstreamError = (error: unknown): NextResponse =>
  error instanceof ApiError
    ? NextResponse.json(
        { error: { code: error.code ?? "UPSTREAM_ERROR", message: error.message, details: error.details ?? {} } },
        { status: error.status },
      )
    : errorResponse(502, "UPSTREAM_UNAVAILABLE", "Serviço indisponível");
