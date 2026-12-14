import type { NextRequest } from "next/server";
import { LoginInputSchema, login, logout } from "@/entities/session";
import {
  badRequest,
  clearRefreshCookie,
  clientIp,
  errorResponse,
  forbidden,
  isSameOrigin,
  sessionResponse,
  upstreamError,
} from "../session-cookie";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return forbidden();

  const input = LoginInputSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!input.success) return badRequest();

  const ip = clientIp(request);
  try {
    const session = await login(input.data, ip);
    if (session.user.coachId) return sessionResponse(session);

    if (session.refreshToken)
      await logout(session.refreshToken, ip).catch(() => {});
    return clearRefreshCookie(
      errorResponse(403, "ATHLETE_ACCOUNT", "Conta de aluno"),
    );
  } catch (error) {
    return upstreamError(error);
  }
}
