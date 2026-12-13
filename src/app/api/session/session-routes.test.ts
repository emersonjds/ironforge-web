import { beforeEach, describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";
import { NextRequest } from "next/server";
import { server } from "@/test/msw/server";
import { API_BASE } from "@/shared/lib/api/client";
import { TEST_SESSION } from "@/shared/lib/msw/auth-handlers";
import { POST as login } from "./login/route";
import { POST as refresh } from "./refresh/route";
import { POST as logout } from "./logout/route";

const PANEL = "http://panel.test";
const THIRTY_DAYS = 30 * 24 * 60 * 60;

function sessionRequest(path: string, init: { cookie?: string; origin?: string | null; body?: unknown } = {}) {
  const headers = new Headers({ "content-type": "application/json" });
  if (init.origin !== null) headers.set("origin", init.origin ?? PANEL);
  if (init.cookie) headers.set("cookie", `ironforge_refresh=${init.cookie}`);
  return new NextRequest(`${PANEL}/api/session/${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(init.body ?? {}),
  });
}

function refreshCookie(response: Response): string {
  return response.headers.getSetCookie().find((cookie) => cookie.startsWith("ironforge_refresh=")) ?? "";
}

let revoked: string[] = [];

beforeEach(() => {
  revoked = [];
  server.use(
    http.post(`${API_BASE}/auth/refresh`, async ({ request }) => {
      const body = (await request.json()) as { refreshToken?: string };
      return body.refreshToken === "refresh-1"
        ? HttpResponse.json({ ...TEST_SESSION, accessToken: "access-2", refreshToken: "refresh-2" })
        : HttpResponse.json({ error: { code: "UNAUTHORIZED", message: "expired" } }, { status: 401 });
    }),
    http.post(`${API_BASE}/auth/logout`, async ({ request }) => {
      const body = (await request.json()) as { refreshToken?: string };
      revoked.push(body.refreshToken ?? "");
      return new HttpResponse(null, { status: 204 });
    }),
  );
});

describe("POST /api/session/login", () => {
  it("guarda o refresh token num cookie HttpOnly e devolve só accessToken e user", async () => {
    const response = await login(
      sessionRequest("login", { body: { email: TEST_SESSION.user.email, password: "demo-ironforge-2026" } }),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ accessToken: TEST_SESSION.accessToken, user: TEST_SESSION.user });
    const cookie = refreshCookie(response);
    expect(cookie).toContain("ironforge_refresh=test-refresh-token");
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Secure/i);
    expect(cookie).toMatch(/SameSite=Strict/i);
    expect(cookie).toContain("Path=/api/session");
    expect(cookie).toContain(`Max-Age=${THIRTY_DAYS}`);
  });

  it("repassa a senha errada como 401 sem cookie", async () => {
    const response = await login(
      sessionRequest("login", { body: { email: TEST_SESSION.user.email, password: "errada" } }),
    );

    expect(response.status).toBe(401);
    expect(refreshCookie(response)).toBe("");
  });

  it("recusa Origin de outro host", async () => {
    const response = await login(
      sessionRequest("login", {
        origin: "http://evil.test",
        body: { email: TEST_SESSION.user.email, password: "demo-ironforge-2026" },
      }),
    );

    expect(response.status).toBe(403);
    expect(refreshCookie(response)).toBe("");
  });
});

describe("POST /api/session/refresh", () => {
  it("rotaciona o cookie e devolve o novo access token", async () => {
    const response = await refresh(sessionRequest("refresh", { cookie: "refresh-1" }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ accessToken: "access-2", user: TEST_SESSION.user });
    const cookie = refreshCookie(response);
    expect(cookie).toContain("ironforge_refresh=refresh-2");
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toContain(`Max-Age=${THIRTY_DAYS}`);
  });

  it("responde 401 sem o cookie", async () => {
    const response = await refresh(sessionRequest("refresh"));
    expect(response.status).toBe(401);
  });

  it("limpa o cookie quando a API recusa o refresh", async () => {
    const response = await refresh(sessionRequest("refresh", { cookie: "expired" }));

    expect(response.status).toBe(401);
    expect(refreshCookie(response)).toContain("Max-Age=0");
  });

  it("recusa requisição sem Origin", async () => {
    const response = await refresh(sessionRequest("refresh", { cookie: "refresh-1", origin: null }));
    expect(response.status).toBe(403);
  });
});

describe("POST /api/session/logout", () => {
  it("revoga na API e limpa o cookie", async () => {
    const response = await logout(sessionRequest("logout", { cookie: "refresh-1" }));

    expect(response.status).toBe(204);
    expect(revoked).toEqual(["refresh-1"]);
    expect(refreshCookie(response)).toContain("Max-Age=0");
    expect(refreshCookie(response)).toContain("Path=/api/session");
  });

  it("limpa o cookie mesmo com a API fora do ar", async () => {
    server.use(http.post(`${API_BASE}/auth/logout`, () => HttpResponse.error()));

    const response = await logout(sessionRequest("logout", { cookie: "refresh-1" }));

    expect(response.status).toBe(204);
    expect(refreshCookie(response)).toContain("Max-Age=0");
  });

  it("responde 401 sem o cookie", async () => {
    const response = await logout(sessionRequest("logout"));
    expect(response.status).toBe(401);
    expect(revoked).toEqual([]);
  });

  it("recusa Origin de outro host", async () => {
    const response = await logout(sessionRequest("logout", { cookie: "refresh-1", origin: "http://evil.test" }));

    expect(response.status).toBe(403);
    expect(revoked).toEqual([]);
  });
});
