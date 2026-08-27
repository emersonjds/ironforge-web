import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "@/test/msw/server";
import { API_BASE } from "@/shared/lib/api/client";
import { AuthProvider, useAuth } from "./AuthContext";
import { clearSession, getSession } from "@/shared/lib/auth/session";
import { TEST_SESSION } from "@/shared/lib/msw/auth-handlers";
import { getCurrentUser } from "@/entities/session";

const pushMock = vi.fn();
const routerMock = { push: pushMock };
vi.mock("next/navigation", () => ({
  useRouter: () => routerMock,
}));

let logoutCalls: string[] = [];

beforeEach(() => {
  logoutCalls = [];
  server.use(
    http.post(`${API_BASE}/auth/logout`, async ({ request }) => {
      const body = (await request.json()) as { refreshToken?: string };
      logoutCalls.push(body.refreshToken ?? "");
      return new HttpResponse(null, { status: 204 });
    }),
  );
});

afterEach(() => {
  pushMock.mockClear();
});

function renderAuth() {
  let auth: ReturnType<typeof useAuth> | undefined;

  function Probe() {
    auth = useAuth();
    return null;
  }

  render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );

  return () => auth as ReturnType<typeof useAuth>;
}

describe("AuthContext logout", () => {
  it("chama a revogação no servidor e limpa a sessão local", async () => {
    const getAuth = renderAuth();
    await waitFor(() => expect(getAuth().session).not.toBeNull());

    act(() => {
      getAuth().logout();
    });

    await waitFor(() => expect(logoutCalls).toEqual([TEST_SESSION.refreshToken]));
    await waitFor(() => expect(getSession()).toBeNull());
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/signin"));
  });

  it("revogação falhando por rede ainda assim completa o sign-out local", async () => {
    server.use(http.post(`${API_BASE}/auth/logout`, () => HttpResponse.error()));

    const getAuth = renderAuth();
    await waitFor(() => expect(getAuth().session).not.toBeNull());

    act(() => {
      getAuth().logout();
    });

    await waitFor(() => expect(getSession()).toBeNull());
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/signin"));
  });

  it("um 401 automático também revoga a sessão no servidor", async () => {
    const getAuth = renderAuth();
    await waitFor(() => expect(getAuth().session).not.toBeNull());

    server.use(http.get(`${API_BASE}/auth/me`, () => new HttpResponse(null, { status: 401 })));
    await expect(getCurrentUser()).rejects.toThrow();

    await waitFor(() => expect(logoutCalls).toEqual([TEST_SESSION.refreshToken]));
    await waitFor(() => expect(getSession()).toBeNull());
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/signin"));
  });

  it("sem sessão ativa, o logout não chama o servidor mas ainda navega para o login", async () => {
    const getAuth = renderAuth();
    await waitFor(() => expect(getAuth().session).not.toBeNull());
    clearSession();

    act(() => {
      getAuth().logout();
    });

    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/signin"));
    expect(logoutCalls).toEqual([]);
  });
});
