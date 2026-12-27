import type { NextRequest } from "next/server";
import {
  CoachSignUpInputSchema,
  logout,
  registerCoach,
} from "@/entities/session";
import {
  badRequest,
  clientIp,
  forbidden,
  isSameOrigin,
  REFRESH_COOKIE,
  sessionResponse,
  upstreamError,
} from "../session-cookie";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return forbidden();

  const input = CoachSignUpInputSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!input.success) return badRequest();

  const ip = clientIp(request);
  const previousToken = request.cookies.get(REFRESH_COOKIE)?.value;
  try {
    const session = await registerCoach(input.data, ip);
    if (previousToken) await logout(previousToken, ip).catch(() => {});
    return sessionResponse(session);
  } catch (error) {
    return upstreamError(error);
  }
}
