import type { NextRequest } from "next/server";
import { CoachSignUpInputSchema, registerCoach } from "@/entities/session";
import {
  badRequest,
  clientIp,
  forbidden,
  isSameOrigin,
  sessionResponse,
  upstreamError,
} from "../session-cookie";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return forbidden();

  const input = CoachSignUpInputSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!input.success) return badRequest();

  try {
    return sessionResponse(await registerCoach(input.data, clientIp(request)));
  } catch (error) {
    return upstreamError(error);
  }
}
