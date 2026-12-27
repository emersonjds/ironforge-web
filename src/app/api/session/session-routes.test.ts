import { HttpResponse, http } from "msw";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { API_BASE } from "@/shared/lib/api/client";
import { TEST_SESSION } from "@/shared/lib/msw/auth-handlers";
import { server } from "@/test/msw/server";
import { POST as login } from "./login/route";
import { POST as logout } from "./logout/route";
import { POST as refresh } from "./refresh/route";
import { POST as register } from "./register/route";

const PANEL = "http://panel.test";
const THIRTY_DAYS = 30 * 24 * 60 * 60;

function sessionRequest(
  path: string,
  init: {
    cookie?: string;
    origin?: string | null;
    body?: unknown;
    headers?: Record<string, string>;
  } = {},
) {
  const headers = new Headers({
    "content-type": "application/json",
    ...init.headers,
  });
  if (init.origin !== null) headers.set("origin", init.origin ?? PANEL);
  if (init.cookie) headers.set("cookie", `ironforge_refresh=${init.cookie}`);
  return new NextRequest(`${PANEL}/api/session/${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(init.body ?? {}),
  });
}

function refreshCookie(response: Response): string {
  return (
    response.headers
      .getSetCookie()
      .find((cookie) => cookie.startsWith("ironforge_refresh=")) ?? ""
  );
}

let revoked: string[] = [];

beforeEach(() => {
  revoked = [];
  vi.stubEnv("PANEL_ORIGIN", PANEL);
  server.use(
    http.post(`${API_BASE}/auth/refresh`, async ({ request }) => {
      const body = (await request.json()) as { refreshToken?: string };
      return body.refreshToken === "refresh-1"
        ? HttpResponse.json({
            ...TEST_SESSION,
            accessToken: "access-2",
            refreshToken: "refresh-2",
          })
        : HttpResponse.json(
            { error: { code: "UNAUTHORIZED", message: "expired" } },
            { status: 401 },
          );
    }),
    http.post(`${API_BASE}/auth/logout`, async ({ request }) => {
      const body = (await request.json()) as { refreshToken?: string };
      revoked.push(body.refreshToken ?? "");
      return new HttpResponse(null, { status: 204 });
    }),
  );
});

describe("POST /api/session/register", () => {
  const SIGN_UP = {
    displayName: "Marina Alves",
    slug: "marina-alves",
    email: "marina@ironforge.test",
    password: "treino-forte-2026",
  };

  it("cria a conta de personal e guarda o refresh token só no cookie", async () => {
    let sentBody: unknown;
    server.use(
      http.post(`${API_BASE}/auth/register`, async ({ request }) => {
        sentBody = await request.json();
        return HttpResponse.json(TEST_SESSION, { status: 201 });
      }),
    );

    const response = await register(
      sessionRequest("register", { body: { ...SIGN_UP, profile: "athlete" } }),
    );

    expect(sentBody).toEqual({ ...SIGN_UP, profile: "coach" });
    expect(await response.json()).toEqual({
      accessToken: TEST_SESSION.accessToken,
      user: TEST_SESSION.user,
    });
    expect(refreshCookie(response)).toContain(
      "ironforge_refresh=test-refresh-token",
    );
  });

  it("repassa e-mail repetido com o código da API e sem cookie", async () => {
    server.use(
      http.post(`${API_BASE}/auth/register`, () =>
        HttpResponse.json(
          { error: { code: "EMAIL_ALREADY_REGISTERED", message: "taken" } },
          { status: 409 },
        ),
      ),
    );

    const response = await register(
      sessionRequest("register", { body: SIGN_UP }),
    );

    expect(response.status).toBe(409);
    expect((await response.json()).error.code).toBe("EMAIL_ALREADY_REGISTERED");
    expect(refreshCookie(response)).toBe("");
  });

  it("revoga a sessão anterior do navegador e repassa o IP do cliente", async () => {
    vi.stubEnv("PANEL_TRUSTED_PROXY_HOPS", "1");
    let forwardedIp: string | null = null;
    server.use(
      http.post(`${API_BASE}/auth/register`, ({ request }) => {
        forwardedIp = request.headers.get("x-forwarded-for");
        return HttpResponse.json(TEST_SESSION, { status: 201 });
      }),
    );

    await register(
      sessionRequest("register", {
        cookie: "previous-coach-token",
        body: SIGN_UP,
        headers: { "x-forwarded-for": "6.6.6.6, 1.2.3.4" },
      }),
    );

    expect(revoked).toEqual(["previous-coach-token"]);
    expect(forwardedIp).toBe("1.2.3.4");
  });

  it("recusa Origin de outro host e corpo inválido", async () => {
    const foreign = await register(
      sessionRequest("register", {
        origin: "http://evil.test",
        body: SIGN_UP,
      }),
    );
    const invalid = await register(
      sessionRequest("register", { body: { ...SIGN_UP, slug: "Marina!" } }),
    );

    expect(foreign.status).toBe(403);
    expect(invalid.status).toBe(400);
  });
});

describe("POST /api/session/login", () => {
  it("guarda o refresh token num cookie HttpOnly e devolve só accessToken e user", async () => {
    const response = await login(
      sessionRequest("login", {
        body: {
          email: TEST_SESSION.user.email,
          password: "demo-ironforge-2026",
        },
      }),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      accessToken: TEST_SESSION.accessToken,
      user: TEST_SESSION.user,
    });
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
      sessionRequest("login", {
        body: { email: TEST_SESSION.user.email, password: "errada" },
      }),
    );

    expect(response.status).toBe(401);
    expect(refreshCookie(response)).toBe("");
  });

  it("recusa Origin de outro host", async () => {
    const response = await login(
      sessionRequest("login", {
        origin: "http://evil.test",
        body: {
          email: TEST_SESSION.user.email,
          password: "demo-ironforge-2026",
        },
      }),
    );

    expect(response.status).toBe(403);
    expect(refreshCookie(response)).toBe("");
  });

  it("recusa corpo inválido com 400 sem chamar a API", async () => {
    const response = await login(
      sessionRequest("login", { body: { email: "não-é-email" } }),
    );

    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("VALIDATION_ERROR");
  });

  it("responde 502 quando a API está fora do ar", async () => {
    server.use(http.post(`${API_BASE}/auth/login`, () => HttpResponse.error()));

    const response = await login(
      sessionRequest("login", {
        body: {
          email: TEST_SESSION.user.email,
          password: "demo-ironforge-2026",
        },
      }),
    );

    expect(response.status).toBe(502);
    expect((await response.json()).error.code).toBe("UPSTREAM_UNAVAILABLE");
  });

  it("erro da API sem code vira UPSTREAM_ERROR", async () => {
    server.use(
      http.post(`${API_BASE}/auth/login`, () =>
        HttpResponse.json({}, { status: 503 }),
      ),
    );

    const response = await login(
      sessionRequest("login", {
        body: {
          email: TEST_SESSION.user.email,
          password: "demo-ironforge-2026",
        },
      }),
    );

    expect(response.status).toBe(503);
    expect((await response.json()).error.code).toBe("UPSTREAM_ERROR");
  });

  it("em desenvolvimento aceita localhost sem PANEL_ORIGIN e emite cookie sem Secure", async () => {
    vi.stubEnv("PANEL_ORIGIN", undefined);
    vi.stubEnv("NODE_ENV", "development");

    const response = await login(
      sessionRequest("login", {
        origin: "http://localhost:3000",
        body: {
          email: TEST_SESSION.user.email,
          password: "demo-ironforge-2026",
        },
      }),
    );

    expect(response.status).toBe(200);
    expect(refreshCookie(response)).not.toMatch(/Secure/i);
  });
});

describe("POST /api/session/refresh", () => {
  it("rotaciona o cookie e devolve o novo access token", async () => {
    const response = await refresh(
      sessionRequest("refresh", { cookie: "refresh-1" }),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      accessToken: "access-2",
      user: TEST_SESSION.user,
    });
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
    const response = await refresh(
      sessionRequest("refresh", { cookie: "expired" }),
    );

    expect(response.status).toBe(401);
    expect(refreshCookie(response)).toContain("Max-Age=0");
  });

  it("recusa requisição sem Origin", async () => {
    const response = await refresh(
      sessionRequest("refresh", { cookie: "refresh-1", origin: null }),
    );
    expect(response.status).toBe(403);
  });
});

describe("POST /api/session/logout", () => {
  it("revoga na API e limpa o cookie", async () => {
    const response = await logout(
      sessionRequest("logout", { cookie: "refresh-1" }),
    );

    expect(response.status).toBe(204);
    expect(revoked).toEqual(["refresh-1"]);
    expect(refreshCookie(response)).toContain("Max-Age=0");
    expect(refreshCookie(response)).toContain("Path=/api/session");
  });

  it("limpa o cookie mesmo com a API fora do ar", async () => {
    server.use(
      http.post(`${API_BASE}/auth/logout`, () => HttpResponse.error()),
    );

    const response = await logout(
      sessionRequest("logout", { cookie: "refresh-1" }),
    );

    expect(response.status).toBe(204);
    expect(refreshCookie(response)).toContain("Max-Age=0");
  });

  it("responde 401 sem o cookie", async () => {
    const response = await logout(sessionRequest("logout"));
    expect(response.status).toBe(401);
    expect(revoked).toEqual([]);
  });

  it("recusa Origin de outro host", async () => {
    const response = await logout(
      sessionRequest("logout", {
        cookie: "refresh-1",
        origin: "http://evil.test",
      }),
    );

    expect(response.status).toBe(403);
    expect(revoked).toEqual([]);
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

const SIGN_IN = {
  email: TEST_SESSION.user.email,
  password: "demo-ironforge-2026",
};

describe("review fixes", () => {
  it("recusa Origin com o mesmo host e outro esquema", async () => {
    const response = await login(
      sessionRequest("login", { origin: "https://panel.test", body: SIGN_IN }),
    );
    expect(response.status).toBe(403);
  });

  it("recusa tudo sem PANEL_ORIGIN fora de desenvolvimento", async () => {
    vi.stubEnv("PANEL_ORIGIN", undefined);
    const response = await login(sessionRequest("login", { body: SIGN_IN }));
    expect(response.status).toBe(403);
  });

  async function forwardedFor(
    hops: string | undefined,
    headers: Record<string, string>,
  ) {
    vi.stubEnv("PANEL_TRUSTED_PROXY_HOPS", hops);
    let forwarded: string | null = "not called";
    server.use(
      http.post(`${API_BASE}/auth/login`, ({ request }) => {
        forwarded = request.headers.get("x-forwarded-for");
        return HttpResponse.json(TEST_SESSION);
      }),
    );
    await login(sessionRequest("login", { body: SIGN_IN, headers }));
    return forwarded;
  }

  it("repassa o IP anexado pelo proxy confiável, não o valor mais à esquerda", async () => {
    expect(
      await forwardedFor("1", { "x-forwarded-for": "6.6.6.6, 1.2.3.4" }),
    ).toBe("1.2.3.4");
    expect(
      await forwardedFor("2", {
        "x-forwarded-for": "6.6.6.6, 1.2.3.4, 10.0.0.1",
      }),
    ).toBe("1.2.3.4");
  });

  it("não repassa IP sem proxy confiável configurado", async () => {
    expect(
      await forwardedFor(undefined, {
        "x-forwarded-for": "6.6.6.6, 1.2.3.4",
        "x-real-ip": "1.2.3.4",
      }),
    ).toBeNull();
    expect(
      await forwardedFor("0", { "x-forwarded-for": "1.2.3.4" }),
    ).toBeNull();
  });

  it("não repassa IP quando há menos entradas que proxies confiáveis", async () => {
    expect(
      await forwardedFor("2", { "x-forwarded-for": "1.2.3.4" }),
    ).toBeNull();
    expect(await forwardedFor("1", {})).toBeNull();
  });

  it("limita a 10 s as chamadas à API de login, refresh e logout", async () => {
    const timeoutSpy = vi
      .spyOn(AbortSignal, "timeout")
      .mockImplementation(() => AbortSignal.abort());

    expect(
      (await login(sessionRequest("login", { body: SIGN_IN }))).status,
    ).toBe(502);
    expect(
      (await refresh(sessionRequest("refresh", { cookie: "refresh-timeout" })))
        .status,
    ).toBe(502);
    expect(
      (await logout(sessionRequest("logout", { cookie: "refresh-timeout" })))
        .status,
    ).toBe(204);

    expect(timeoutSpy.mock.calls).toEqual([[10_000], [10_000], [10_000]]);
    timeoutSpy.mockRestore();
  });

  describe("cache da renovação compartilhada", () => {
    function countingRefresh(outcomes: ("ok" | "fail")[]) {
      const calls = { count: 0 };
      server.use(
        http.post(`${API_BASE}/auth/refresh`, () => {
          const outcome = outcomes[calls.count] ?? "ok";
          calls.count += 1;
          return outcome === "ok"
            ? HttpResponse.json({
                ...TEST_SESSION,
                refreshToken: `rotated-${calls.count}`,
              })
            : HttpResponse.json(
                { error: { code: "INTERNAL", message: "boom" } },
                { status: 500 },
              );
        }),
      );
      return calls;
    }

    const expiryTimers = (spy: { mock: { calls: unknown[][] } }) =>
      spy.mock.calls
        .filter(([, delay]) => delay === 10_000)
        .map(([callback]) => callback as () => void);

    it("falha libera a entrada na hora", async () => {
      const calls = countingRefresh(["fail", "ok"]);
      await refresh(sessionRequest("refresh", { cookie: "cache-fail" }));
      await refresh(sessionRequest("refresh", { cookie: "cache-fail" }));
      expect(calls.count).toBe(2);
    });

    it("sucesso expira depois de 10 s", async () => {
      const timers = vi.spyOn(globalThis, "setTimeout");
      const calls = countingRefresh(["ok", "ok"]);
      await refresh(sessionRequest("refresh", { cookie: "cache-expiry" }));
      expiryTimers(timers).forEach((expire) => expire());
      await refresh(sessionRequest("refresh", { cookie: "cache-expiry" }));
      expect(calls.count).toBe(2);
      timers.mockRestore();
    });

    it("timer antigo não remove a entrada mais nova", async () => {
      const timers = vi.spyOn(globalThis, "setTimeout");
      const calls = countingRefresh(["fail", "ok", "ok"]);
      await refresh(sessionRequest("refresh", { cookie: "cache-stale" }));
      const [staleExpiry] = expiryTimers(timers);
      await refresh(sessionRequest("refresh", { cookie: "cache-stale" }));
      staleExpiry();
      await refresh(sessionRequest("refresh", { cookie: "cache-stale" }));
      expect(calls.count).toBe(2);
      timers.mockRestore();
    });
  });

  it("conta de aluno: revoga a sessão, limpa o cookie e responde 403 ATHLETE_ACCOUNT sem token", async () => {
    server.use(
      http.post(`${API_BASE}/auth/login`, () =>
        HttpResponse.json({
          ...TEST_SESSION,
          refreshToken: "athlete-refresh",
          user: { ...TEST_SESSION.user, coachId: null, athleteId: "athlete-1" },
        }),
      ),
    );

    const response = await login(sessionRequest("login", { body: SIGN_IN }));

    expect(response.status).toBe(403);
    const body = await response.json();
    expect(body.error.code).toBe("ATHLETE_ACCOUNT");
    expect(JSON.stringify(body)).not.toContain(TEST_SESSION.accessToken);
    expect(revoked).toEqual(["athlete-refresh"]);
    expect(refreshCookie(response)).toContain("Max-Age=0");
  });

  it("refreshToken null da API limpa o cookie", async () => {
    server.use(
      http.post(`${API_BASE}/auth/refresh`, () =>
        HttpResponse.json({ ...TEST_SESSION, refreshToken: null }),
      ),
    );

    const response = await refresh(
      sessionRequest("refresh", { cookie: "refresh-null" }),
    );

    expect(response.status).toBe(200);
    expect(refreshCookie(response)).toContain("Max-Age=0");
  });

  it("erro da API repassa só code e status, com mensagem local fixa", async () => {
    server.use(
      http.post(`${API_BASE}/auth/refresh`, () =>
        HttpResponse.json(
          {
            error: {
              code: "RATE_LIMITED",
              message: "upstream detail",
              details: { retryAfter: 30 },
            },
          },
          { status: 429 },
        ),
      ),
    );

    const response = await refresh(
      sessionRequest("refresh", { cookie: "refresh-429" }),
    );

    expect(response.status).toBe(429);
    const body = await response.json();
    expect(body.error.code).toBe("RATE_LIMITED");
    expect(JSON.stringify(body)).not.toContain("upstream detail");
    expect(body.error.details).toEqual({});
  });

  it("duas renovações com o mesmo cookie recebem o mesmo par rotacionado com uma chamada à API", async () => {
    let calls = 0;
    server.use(
      http.post(`${API_BASE}/auth/refresh`, async () => {
        calls += 1;
        await new Promise((resolve) => setTimeout(resolve, 20));
        return HttpResponse.json({
          ...TEST_SESSION,
          accessToken: `access-${calls}`,
          refreshToken: `rotated-${calls}`,
        });
      }),
    );

    const [first, second] = await Promise.all([
      refresh(sessionRequest("refresh", { cookie: "shared-cookie" })),
      refresh(sessionRequest("refresh", { cookie: "shared-cookie" })),
    ]);
    const late = await refresh(
      sessionRequest("refresh", { cookie: "shared-cookie" }),
    );

    expect(calls).toBe(1);
    for (const response of [first, second, late]) {
      expect((await response.json()).accessToken).toBe("access-1");
      expect(refreshCookie(response)).toContain("ironforge_refresh=rotated-1");
    }
  });
});
