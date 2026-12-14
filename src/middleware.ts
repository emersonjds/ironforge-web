import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

const apiOrigin = new URL(
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3333",
).origin;

/**
 * React Refresh reconstrói stack traces com eval() e o dev server não sobe sem
 * isso. Só em desenvolvimento: em produção o React nunca chama eval(), e abrir
 * essa brecha lá desmontaria a defesa contra XSS que o nonce constrói.
 */
const scriptSrcExtras =
  process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";

export function middleware(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");

  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'${scriptSrcExtras}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' https: data:",
    "frame-src https://www.youtube.com https://www.youtube-nocookie.com",
    `connect-src 'self' ${apiOrigin}`,
    "frame-ancestors 'none'",
  ].join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()",
  );
  response.headers.set("X-Frame-Options", "DENY");

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg).*)"],
};
