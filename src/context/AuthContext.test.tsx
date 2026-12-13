import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "@/test/msw/server";
import { API_BASE } from "@/shared/lib/api/client";
import { AuthProvider, useAuth } from "./AuthContext";
import { clearSession, getSession, saveSession } from "@/shared/lib/auth/session";
import { TEST_SESSION } from "@/shared/lib/msw/auth-handlers";
import { getCurrentUser, signIn } from "@/entities/session";

const pushMock = vi.fn();
const routerMock = { push: pushMock };
vi.mock("next/navigation", () => ({
  useRouter: () => routerMock,
}));

const BROWSER_SESSION = { accessToken: TEST_SESSION.accessToken, user: TEST_SESSION.user };

let logoutCalls = 0;
let refreshCalls = 0;

beforeEach(() => {
  logoutCalls = 0;
  refreshCalls = 0;
  server.use(
    http.post("*/api/session/logout", () => {
      logoutCalls += 1;
      return new HttpResponse(null, { status: 204 });
    }),
    http.post("*/api/session/refresh", () => {
      refreshCalls += 1;
      return HttpResponse.json({ ...BROWSER_SESSION, accessToken: "restored-access-token" });
    }),
  );
});

afterEach(() => {
  pushMock.mockClear();
  window.localStorage.clear();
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

describe("AuthContext on load", () => {
  it("restaura a sessão pelo cookie quando a memória está vazia", async () => {
    clearSession();
    const getAuth = renderAuth();

    await waitFor(() => expect(getAuth().session?.accessToken).toBe("restored-access-token"));
    expect(getAuth().isLoading).toBe(false);
    expect(refreshCalls).toBe(1);
  });

  it("sem cookie, termina deslogado", async () => {
    clearSession();
    server.use(http.post("*/api/session/refresh", () => new HttpResponse(null, { status: 401 })));
    const getAuth = renderAuth();

    await waitFor(() => expect(getAuth().isLoading).toBe(false));
    expect(getAuth().session).toBeNull();
  });

  it("apaga a sessão antiga do localStorage", async () => {
    window.localStorage.setItem("ironforge:session", JSON.stringify(BROWSER_SESSION));
    const getAuth = renderAuth();

    await waitFor(() => expect(getAuth().isLoading).toBe(false));
    expect(window.localStorage.getItem("ironforge:session")).toBeNull();
  });

  it("o login não deixa o access token no localStorage", async () => {
    clearSession();
    server.use(http.post("*/api/session/login", () => HttpResponse.json(BROWSER_SESSION)));

    saveSession(await signIn({ email: TEST_SESSION.user.email, password: "demo-ironforge-2026" }));

    expect(getSession()).toEqual(BROWSER_SESSION);
    const stored = Object.keys(window.localStorage).map((key) => window.localStorage.getItem(key));
    expect(stored.join("\n")).not.toContain(TEST_SESSION.accessToken);
  });
});

describe("AuthContext logout", () => {
  it("encerra a sessão no servidor e limpa a sessão local", async () => {
    const getAuth = renderAuth();
    await waitFor(() => expect(getAuth().session).not.toBeNull());

    act(() => {
      getAuth().logout();
    });

    await waitFor(() => expect(logoutCalls).toBe(1));
    await waitFor(() => expect(getSession()).toBeNull());
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/signin"));
  });

  it("encerramento falhando por rede ainda assim completa o sign-out local", async () => {
    server.use(http.post("*/api/session/logout", () => HttpResponse.error()));

    const getAuth = renderAuth();
    await waitFor(() => expect(getAuth().session).not.toBeNull());

    act(() => {
      getAuth().logout();
    });

    await waitFor(() => expect(getSession()).toBeNull());
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/signin"));
  });

  it("encerramento falhando com 500 ainda assim completa o sign-out local", async () => {
    server.use(http.post("*/api/session/logout", () => new HttpResponse(null, { status: 500 })));

    const getAuth = renderAuth();
    await waitFor(() => expect(getAuth().session).not.toBeNull());

    act(() => {
      getAuth().logout();
    });

    await waitFor(() => expect(getSession()).toBeNull());
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/signin"));
  });

  it("clique duplo em sair encerra uma vez só", async () => {
    const getAuth = renderAuth();
    await waitFor(() => expect(getAuth().session).not.toBeNull());

    act(() => {
      getAuth().logout();
      getAuth().logout();
    });

    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/signin"));
    expect(logoutCalls).toBe(1);
  });

  it("um 401 automático com o refresh recusado limpa só localmente, sem encerrar de novo", async () => {
    const getAuth = renderAuth();
    await waitFor(() => expect(getAuth().session).not.toBeNull());

    server.use(
      http.get(`${API_BASE}/auth/me`, () => new HttpResponse(null, { status: 401 })),
      http.post("*/api/session/refresh", () => new HttpResponse(null, { status: 401 })),
    );
    await expect(getCurrentUser()).rejects.toThrow();

    await waitFor(() => expect(getSession()).toBeNull());
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/signin"));
    expect(logoutCalls).toBe(0);
  });

  it("um 401 automático depois de renovar encerra a sessão renovada", async () => {
    const getAuth = renderAuth();
    await waitFor(() => expect(getAuth().session).not.toBeNull());

    server.use(http.get(`${API_BASE}/auth/me`, () => new HttpResponse(null, { status: 401 })));
    await expect(getCurrentUser()).rejects.toThrow();

    expect(refreshCalls).toBe(1);
    await waitFor(() => expect(logoutCalls).toBe(1));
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
    expect(logoutCalls).toBe(0);
  });
});
