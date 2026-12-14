import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";
import { type ApiSession, refreshSession } from "@/entities/session";
import { ApiError } from "@/shared/lib/api/client";
import {
  clearRefreshCookie,
  clientIp,
  forbidden,
  isSameOrigin,
  REFRESH_COOKIE,
  sessionResponse,
  unauthorized,
  upstreamError,
} from "../session-cookie";

const SHARED_RESULT_MS = 10_000;
const inFlight = new Map<string, Promise<ApiSession>>();

const refreshShared = (
  refreshToken: string,
  ip: string | undefined,
): Promise<ApiSession> => {
  const key = createHash("sha256").update(refreshToken).digest("hex");
  const existing = inFlight.get(key);
  if (existing) return existing;

  const pending = refreshSession(refreshToken, ip);
  inFlight.set(key, pending);
  const release = () => {
    if (inFlight.get(key) === pending) inFlight.delete(key);
  };
  pending.catch(release);
  setTimeout(release, SHARED_RESULT_MS).unref();
  return pending;
};

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return forbidden();

  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) return unauthorized();

  try {
    return sessionResponse(
      await refreshShared(refreshToken, clientIp(request)),
    );
  } catch (error) {
    const response = upstreamError(error);
    return error instanceof ApiError && error.status === 401
      ? clearRefreshCookie(response)
      : response;
  }
}
