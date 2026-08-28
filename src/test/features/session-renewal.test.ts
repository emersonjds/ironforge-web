import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { z } from "zod";
import { server } from "@/test/msw/server";
import { API_BASE, apiGet, setRefreshHandler, setUnauthorizedHandler } from "@/shared/lib/api/client";
import { clearSession, saveSession } from "@/shared/lib/auth/session";

const Payload = z.object({ ok: z.boolean() });

const SESSION = {
  accessToken: "expired-token",
  refreshToken: "refresh-token",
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
      throw new Error("refresh recusado");
    });
    server.use(protectedRouteThatExpired("/coaches/me"));

    await expect(apiGet("/coaches/me", Payload)).rejects.toThrow();
    expect(signOut).toHaveBeenCalledOnce();
  });

  it("não tenta renovar quando não há refresh token guardado", async () => {
    clearSession();
    saveSession({ ...SESSION, refreshToken: null });
    const refresh = vi.fn(async () => ({ accessToken: "renewed-token" }));
    const signOut = vi.fn();
    setRefreshHandler(refresh);
    setUnauthorizedHandler(signOut);
    server.use(protectedRouteThatExpired("/coaches/me"));

    await expect(apiGet("/coaches/me", Payload)).rejects.toThrow();
    expect(refresh).not.toHaveBeenCalled();
    expect(signOut).toHaveBeenCalledOnce();
  });
});
