import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AdminLayout from "@/app/(admin)/layout";
import SignInForm from "@/components/auth/SignInForm";
import { getCurrentUser } from "@/entities/session";
import { API_BASE } from "@/shared/lib/api/client";
import { clearSession, getSession } from "@/shared/lib/auth/session";
import { TEST_SESSION } from "@/shared/lib/msw/auth-handlers";
import { server } from "@/test/msw/server";
import { AuthProvider, useAuth } from "./AuthContext";
import { SidebarProvider } from "./SidebarContext";

const pushMock = vi.fn();
const replaceMock = vi.fn();
const routerMock = { push: pushMock, replace: replaceMock };
vi.mock("next/navigation", () => ({
  useRouter: () => routerMock,
  usePathname: () => "/",
}));

const BROWSER_SESSION = {
  accessToken: TEST_SESSION.accessToken,
  user: TEST_SESSION.user,
};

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
      return HttpResponse.json({
        ...BROWSER_SESSION,
        accessToken: "restored-access-token",
      });
    }),
  );
});

afterEach(() => {
  pushMock.mockClear();
  replaceMock.mockClear();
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

    await waitFor(() =>
      expect(getAuth().session?.accessToken).toBe("restored-access-token"),
    );
    expect(getAuth().isLoading).toBe(false);
    expect(refreshCalls).toBe(1);
  });

  it("sem cookie, termina deslogado", async () => {
    clearSession();
    server.use(
      http.post(
        "*/api/session/refresh",
        () => new HttpResponse(null, { status: 401 }),
      ),
    );
    const getAuth = renderAuth();

    await waitFor(() => expect(getAuth().isLoading).toBe(false));
    expect(getAuth().session).toBeNull();
  });

  it("apaga a sessão antiga do localStorage", async () => {
    window.localStorage.setItem(
      "ironforge:session",
      JSON.stringify(BROWSER_SESSION),
    );
    const getAuth = renderAuth();

    await waitFor(() => expect(getAuth().isLoading).toBe(false));
    expect(window.localStorage.getItem("ironforge:session")).toBeNull();
  });

  it("duas restaurações simultâneas fazem uma renovação só", async () => {
    clearSession();
    render(
      <>
        <AuthProvider>{null}</AuthProvider>
        <AuthProvider>{null}</AuthProvider>
      </>,
    );

    await waitFor(() =>
      expect(getSession()?.accessToken).toBe("restored-access-token"),
    );
    expect(refreshCalls).toBe(1);
  });

  it("montagem dupla do Strict Mode faz uma renovação só", async () => {
    clearSession();
    render(
      <StrictMode>
        <AuthProvider>{null}</AuthProvider>
      </StrictMode>,
    );

    await waitFor(() =>
      expect(getSession()?.accessToken).toBe("restored-access-token"),
    );
    expect(refreshCalls).toBe(1);
  });

  it("429 na restauração mostra tentar de novo e não manda para o login", async () => {
    clearSession();
    server.use(
      http.post(
        "*/api/session/refresh",
        () => new HttpResponse(null, { status: 429 }),
      ),
    );

    render(
      <SidebarProvider>
        <AuthProvider>
          <AdminLayout>
            <p>painel</p>
          </AdminLayout>
        </AuthProvider>
      </SidebarProvider>,
    );

    const retry = await screen.findByRole("button", { name: "Tentar de novo" });
    expect(replaceMock).not.toHaveBeenCalled();
    expect(pushMock).not.toHaveBeenCalled();

    server.use(
      http.post(
        "*/api/session/refresh",
        () => new HttpResponse(null, { status: 401 }),
      ),
    );
    fireEvent.click(retry);

    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith("/signin"));
    expect(screen.queryByText("painel")).not.toBeInTheDocument();
  });
});

describe("AuthContext sign-in", () => {
  function renderSignIn() {
    render(
      <AuthProvider>
        <SignInForm />
      </AuthProvider>,
    );
  }

  async function submit(password = "demo-ironforge-2026") {
    fireEvent.change(screen.getByPlaceholderText("voce@exemplo.com"), {
      target: { value: TEST_SESSION.user.email },
    });
    fireEvent.change(screen.getByPlaceholderText("Digite sua senha"), {
      target: { value: password },
    });
    fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
  }

  it("depois de entrar, o localStorage não guarda nenhum token", async () => {
    clearSession();
    server.use(
      http.post(
        "*/api/session/refresh",
        () => new HttpResponse(null, { status: 401 }),
      ),
    );
    renderSignIn();

    await submit();

    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/"));
    expect(getSession()?.accessToken).toBe(TEST_SESSION.accessToken);
    const stored = Object.keys(window.localStorage).map((key) =>
      window.localStorage.getItem(key),
    );
    expect(stored.join("\n")).not.toContain(TEST_SESSION.accessToken);
    expect(stored.join("\n")).not.toContain(TEST_SESSION.refreshToken);
  });

  it("conta de aluno mostra a mensagem fixa", async () => {
    clearSession();
    server.use(
      http.post(
        "*/api/session/refresh",
        () => new HttpResponse(null, { status: 401 }),
      ),
      http.post("*/api/session/login", () =>
        HttpResponse.json(
          { error: { code: "ATHLETE_ACCOUNT", message: "x", details: {} } },
          { status: 403 },
        ),
      ),
    );
    renderSignIn();

    await submit();

    expect(
      await screen.findByText(/Esta conta é de aluno/),
    ).toBeInTheDocument();
    expect(getSession()).toBeNull();
  });
});

describe("AuthContext between tabs", () => {
  it("sair numa aba encerra a sessão nas outras", async () => {
    const getAuth = renderAuth();
    await waitFor(() => expect(getAuth().session).not.toBeNull());
    const otherTab = new BroadcastChannel("ironforge-session");

    otherTab.postMessage("signed-out");

    await waitFor(() => expect(getAuth().session).toBeNull());
    expect(getSession()).toBeNull();
    expect(pushMock).toHaveBeenCalledWith("/signin");
    expect(logoutCalls).toBe(0);
    otherTab.close();
  });

  it("o logout avisa as outras abas", async () => {
    const messages: unknown[] = [];
    const otherTab = new BroadcastChannel("ironforge-session");
    otherTab.onmessage = (event) => messages.push(event.data);
    const getAuth = renderAuth();
    await waitFor(() => expect(getAuth().session).not.toBeNull());

    act(() => {
      getAuth().logout();
    });

    await waitFor(() => expect(messages).toEqual(["signed-out"]));
    otherTab.close();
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
    server.use(
      http.post(
        "*/api/session/logout",
        () => new HttpResponse(null, { status: 500 }),
      ),
    );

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
      http.get(
        `${API_BASE}/auth/me`,
        () => new HttpResponse(null, { status: 401 }),
      ),
      http.post(
        "*/api/session/refresh",
        () => new HttpResponse(null, { status: 401 }),
      ),
    );
    await expect(getCurrentUser()).rejects.toThrow();

    await waitFor(() => expect(getSession()).toBeNull());
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/signin"));
    expect(logoutCalls).toBe(0);
  });

  it("um 401 automático depois de renovar encerra a sessão renovada", async () => {
    const getAuth = renderAuth();
    await waitFor(() => expect(getAuth().session).not.toBeNull());

    server.use(
      http.get(
        `${API_BASE}/auth/me`,
        () => new HttpResponse(null, { status: 401 }),
      ),
    );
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
