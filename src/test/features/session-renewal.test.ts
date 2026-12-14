import { HttpResponse, http } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { login, restoreSession } from "@/entities/session";
import {
  API_BASE,
  ApiError,
  apiGet,
  apiPost,
  setRefreshHandler,
  setUnauthorizedHandler,
} from "@/shared/lib/api/client";
import { clearSession, saveSession } from "@/shared/lib/auth/session";
import { resetMockSession } from "@/shared/lib/msw/auth-handlers";
import { server } from "@/test/msw/server";

const Payload = z.object({ ok: z.boolean() });

const SESSION = {
  accessToken: "expired-token",
  user: {
    id: "coach-1",
    email: "coach@ironforge.test",
    displayName: "Coach",
    avatarUrl: null,
    coachId: "coach-1",
    athleteId: null,
    createdAt: new Date().toISOString(),
  },
};

/** Answers 401 for the stale token and 200 once the renewed one arrives. */
function protectedRouteThatExpired(path: string) {
  return http.get(`${API_BASE}${path}`, ({ request }) => {
    const authorization = request.headers.get("authorization");

    return authorization === "Bearer renewed-token"
      ? HttpResponse.json({ ok: true })
      : new HttpResponse(null, { status: 401 });
  });
}

beforeEach(() => {
  saveSession(SESSION);
});

afterEach(() => {
  clearSession();
  setRefreshHandler(null);
  setUnauthorizedHandler(null);
  vi.restoreAllMocks();
});

describe("renovação de sessão", () => {
  it("renova e repete a requisição em vez de derrubar a sessão", async () => {
    const signOut = vi.fn();
    setUnauthorizedHandler(signOut);
    setRefreshHandler(async () => ({ accessToken: "renewed-token" }));
    server.use(protectedRouteThatExpired("/coaches/me"));

    await expect(apiGet("/coaches/me", Payload)).resolves.toEqual({ ok: true });
    expect(signOut).not.toHaveBeenCalled();
  });

  it("renova uma vez só quando várias requisições expiram juntas", async () => {
    const refresh = vi.fn(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
      return { accessToken: "renewed-token" };
    });
    setRefreshHandler(refresh);
    server.use(
      protectedRouteThatExpired("/coaches/me"),
      protectedRouteThatExpired("/athletes"),
      protectedRouteThatExpired("/videos"),
    );

    await Promise.all([
      apiGet("/coaches/me", Payload),
      apiGet("/athletes", Payload),
      apiGet("/videos", Payload),
    ]);

    // More than one would rotate the token twice, and the server revokes the
    // whole family on reuse — signing the coach out mid-task.
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("derruba a sessão quando a própria renovação falha", async () => {
    const signOut = vi.fn();
    setUnauthorizedHandler(signOut);
    setRefreshHandler(async () => {
      throw new ApiError(401, "refresh recusado");
    });
    server.use(protectedRouteThatExpired("/coaches/me"));

    await expect(apiGet("/coaches/me", Payload)).rejects.toThrow();
    expect(signOut).toHaveBeenCalledOnce();
  });

  it.each([
    ["502", new ApiError(502, "Serviço indisponível")],
    ["erro de rede", new TypeError("Failed to fetch")],
  ])(
    "mantém a sessão quando a renovação falha com %s",
    async (_label, failure) => {
      const signOut = vi.fn();
      setUnauthorizedHandler(signOut);
      setRefreshHandler(async () => {
        throw failure;
      });
      server.use(protectedRouteThatExpired("/coaches/me"));

      await expect(apiGet("/coaches/me", Payload)).rejects.toBe(failure);
      expect(signOut).not.toHaveBeenCalled();
    },
  );

  it("desiste da renovação que não responde em 10 s", async () => {
    const timeout = new AbortController();
    const timeoutSpy = vi
      .spyOn(AbortSignal, "timeout")
      .mockReturnValue(timeout.signal);
    const signOut = vi.fn();
    setUnauthorizedHandler(signOut);
    setRefreshHandler(() => new Promise(() => {}));
    server.use(protectedRouteThatExpired("/coaches/me"));

    const pending = apiGet("/coaches/me", Payload);
    await vi.waitFor(() => expect(timeoutSpy).toHaveBeenCalledWith(10_000));
    timeout.abort(new DOMException("timeout", "TimeoutError"));

    await expect(pending).rejects.toMatchObject({ name: "TimeoutError" });
    expect(signOut).not.toHaveBeenCalled();
  });

  it("passa o timeout de 10 s ao Web Lock da renovação", async () => {
    const request = vi.fn(
      (
        _name: string,
        _options: { signal: AbortSignal },
        callback: () => Promise<unknown>,
      ) => callback(),
    );
    vi.stubGlobal("navigator", { ...navigator, locks: { request } });
    setRefreshHandler(async () => ({ accessToken: "renewed-token" }));
    server.use(protectedRouteThatExpired("/coaches/me"));

    await expect(apiGet("/coaches/me", Payload)).resolves.toEqual({ ok: true });
    expect(request).toHaveBeenCalledWith(
      "ironforge-refresh",
      { signal: expect.any(AbortSignal) },
      expect.any(Function),
    );
    vi.unstubAllGlobals();
  });

  it("resetMockSession volta o mock a uma sessão ativa", async () => {
    await fetch(new URL("/api/session/logout", window.location.origin), {
      method: "POST",
    });
    resetMockSession();

    await expect(restoreSession()).resolves.toMatchObject({
      accessToken: expect.any(String),
    });
  });

  it("derruba a sessão sem tentar renovar quando não há renovação registrada", async () => {
    const signOut = vi.fn();
    setUnauthorizedHandler(signOut);
    server.use(protectedRouteThatExpired("/coaches/me"));

    await expect(apiGet("/coaches/me", Payload)).rejects.toThrow();
    expect(signOut).toHaveBeenCalledOnce();
  });

  /**
   * The handler the AuthProvider actually registers goes back out through the
   * api client, so /auth/refresh itself travels the renewal path. The mocked
   * handlers above never touch HTTP and cannot see what that composition does.
   */
  function realRefreshHandler() {
    return async () => {
      const renewed = await restoreSession();
      saveSession(renewed);
      return renewed;
    };
  }

  it("desiste quando o próprio refresh token está vencido, em vez de travar", async () => {
    const signOut = vi.fn();
    setUnauthorizedHandler(signOut);
    setRefreshHandler(realRefreshHandler());
    server.use(
      protectedRouteThatExpired("/coaches/me"),
      http.post(
        "*/api/session/refresh",
        () => new HttpResponse(null, { status: 401 }),
      ),
    );

    const settled = await Promise.race([
      apiGet("/coaches/me", Payload).then(
        () => "resolvido",
        () => "rejeitado",
      ),
      new Promise((resolve) => setTimeout(() => resolve("travado"), 1000)),
    ]);

    expect(settled).toBe("rejeitado");
    expect(signOut).toHaveBeenCalled();
  });

  it("não deixa a sessão morta envenenar as requisições seguintes", async () => {
    setUnauthorizedHandler(vi.fn());
    setRefreshHandler(realRefreshHandler());
    server.use(
      protectedRouteThatExpired("/coaches/me"),
      http.post(
        "*/api/session/refresh",
        () => new HttpResponse(null, { status: 401 }),
      ),
    );

    await apiGet("/coaches/me", Payload).catch(() => null);

    const second = await Promise.race([
      apiGet("/coaches/me", Payload).then(
        () => "resolvido",
        () => "rejeitado",
      ),
      new Promise((resolve) => setTimeout(() => resolve("travado"), 1000)),
    ]);

    expect(second).toBe("rejeitado");
  });

  it("não renova nem repete o login quando a senha está errada", async () => {
    const signOut = vi.fn();
    const attempts = vi.fn();
    const refresh = vi.fn(async () => ({ accessToken: "renewed-token" }));
    setUnauthorizedHandler(signOut);
    setRefreshHandler(refresh);
    server.use(
      http.post(`${API_BASE}/auth/login`, () => {
        attempts();

        return new HttpResponse(null, { status: 401 });
      }),
    );

    await expect(
      login({ email: "coach@ironforge.test", password: "senha-errada" }),
    ).rejects.toThrow();

    // A second attempt would burn the backend lockout counter twice for one typo.
    expect(attempts).toHaveBeenCalledOnce();
    expect(refresh).not.toHaveBeenCalled();
    expect(signOut).not.toHaveBeenCalled();
  });

  it("continua renovando em rotas autenticadas sob /auth", async () => {
    setRefreshHandler(async () => ({ accessToken: "renewed-token" }));
    server.use(protectedRouteThatExpired("/auth/me"));

    await expect(apiGet("/auth/me", Payload)).resolves.toEqual({ ok: true });
  });

  it("não renova quando quem chama passou um token explícito", async () => {
    const refresh = vi.fn(async () => ({ accessToken: "renewed-token" }));
    setRefreshHandler(refresh);
    server.use(protectedRouteThatExpired("/coaches/me"));

    await expect(
      apiGet("/coaches/me", Payload, { token: "outro-token" }),
    ).rejects.toThrow();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("preserva corpo e chave de idempotência ao repetir a requisição", async () => {
    const seen: { body: unknown; key: string | null }[] = [];
    setRefreshHandler(async () => ({ accessToken: "renewed-token" }));
    server.use(
      http.post(`${API_BASE}/athletes`, async ({ request }) => {
        seen.push({
          body: await request.json(),
          key: request.headers.get("idempotency-key"),
        });

        return request.headers.get("authorization") === "Bearer renewed-token"
          ? HttpResponse.json({ ok: true })
          : new HttpResponse(null, { status: 401 });
      }),
    );

    await apiPost("/athletes", { displayName: "Bruno" }, Payload, {
      idempotencyKey: "chave-1",
    });

    expect(seen).toHaveLength(2);
    expect(seen[0]).toEqual(seen[1]);
  });
});
