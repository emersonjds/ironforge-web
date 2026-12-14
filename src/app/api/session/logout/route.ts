import { type NextRequest, NextResponse } from "next/server";
import { logout } from "@/entities/session";
import {
  clearRefreshCookie,
  clientIp,
  forbidden,
  isSameOrigin,
  REFRESH_COOKIE,
  unauthorized,
} from "../session-cookie";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return forbidden();

  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) return clearRefreshCookie(unauthorized());

  await logout(refreshToken, clientIp(request)).catch(() => {});
  return clearRefreshCookie(new NextResponse(null, { status: 204 }));
}
