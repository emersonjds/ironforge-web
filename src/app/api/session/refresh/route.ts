import type { NextRequest } from "next/server";
import { ApiError } from "@/shared/lib/api/client";
import { refreshSession } from "@/entities/session";
import {
  REFRESH_COOKIE,
  clearRefreshCookie,
  forbidden,
  isSameOrigin,
  sessionResponse,
  unauthorized,
  upstreamError,
} from "../session-cookie";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return forbidden();

  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) return unauthorized();

  try {
    return sessionResponse(await refreshSession(refreshToken));
  } catch (error) {
    const response = upstreamError(error);
    return error instanceof ApiError && error.status === 401 ? clearRefreshCookie(response) : response;
  }
}
