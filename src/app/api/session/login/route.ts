import type { NextRequest } from "next/server";
import { login, LoginInputSchema } from "@/entities/session";
import { badRequest, forbidden, isSameOrigin, sessionResponse, upstreamError } from "../session-cookie";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return forbidden();

  const input = LoginInputSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return badRequest();

  try {
    const session = await login(input.data);
    return sessionResponse(session, session.user.coachId !== null);
  } catch (error) {
    return upstreamError(error);
  }
}
