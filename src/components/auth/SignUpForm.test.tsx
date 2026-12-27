import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "@/context/AuthContext";
import { clearSession, getSession } from "@/shared/lib/auth/session";
import { TEST_SESSION } from "@/shared/lib/msw/auth-handlers";
import { server } from "@/test/msw/server";
import { renderWithProviders } from "@/test/test-utils";
import SignUpForm from "./SignUpForm";

const pushMock = vi.fn();
const routerMock = { push: pushMock, replace: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => routerMock }));

const VALID = {
  Nome: "Marina Alves",
  "Endereço da sua página": "marina-alves",
  "E-mail": "marina@ironforge.test",
  Senha: "treino-forte-2026",
};

let sentBodies: unknown[] = [];

const answerWith = (status: number, body: Record<string, unknown>) =>
  server.use(
    http.post("*/api/session/register", async ({ request }) => {
      sentBodies.push(await request.json());
      return HttpResponse.json(body, { status });
    }),
  );

const errorBody = (code: string) => ({
  error: { code, message: code, details: {} },
});

const fillAndSubmit = (values: Partial<typeof VALID> = {}) => {
  for (const [label, value] of Object.entries({ ...VALID, ...values })) {
    fireEvent.change(
      screen.getByLabelText(new RegExp(`^${label}`), { selector: "input" }),
      { target: { value } },
    );
  }
  fireEvent.click(screen.getByRole("button", { name: "Criar conta" }));
};

const renderForm = () =>
  renderWithProviders(
    <AuthProvider>
      <SignUpForm />
    </AuthProvider>,
  );

beforeEach(() => {
  sentBodies = [];
  clearSession();
  server.use(
    http.post("*/api/session/refresh", () =>
      HttpResponse.json(errorBody("UNAUTHORIZED"), { status: 401 }),
    ),
  );
});

afterEach(() => pushMock.mockClear());

describe("SignUpForm", () => {
  it("cria a conta, guarda a sessão e abre o painel", async () => {
    answerWith(201, {
      accessToken: TEST_SESSION.accessToken,
      user: TEST_SESSION.user,
    });
    renderForm();
    fillAndSubmit();

    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/"));
    expect(sentBodies).toEqual([
      {
        displayName: "Marina Alves",
        slug: "marina-alves",
        email: "marina@ironforge.test",
        password: "treino-forte-2026",
      },
    ]);
    expect(getSession()?.accessToken).toBe(TEST_SESSION.accessToken);
    expect(screen.getByRole("button", { name: "Criar conta" })).toBeDisabled();
  });

  it.each([
    [{ Nome: " " }, "Informe seu nome"],
    [
      { "Endereço da sua página": "Marina Alves" },
      "Use só letras minúsculas, números e hífen",
    ],
    [{ "E-mail": "marina" }, "Informe um e-mail válido"],
    [{ Senha: "curta" }, "A senha precisa de pelo menos 10 caracteres"],
    [{ Senha: "marina-treino-2026" }, "A senha não pode conter o seu e-mail"],
  ])("não envia com campo inválido %o", async (values, message) => {
    answerWith(201, {});
    renderForm();
    fillAndSubmit(values);

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(sentBodies).toEqual([]);
  });

  it.each([
    [
      409,
      "EMAIL_ALREADY_REGISTERED",
      "Este e-mail já tem conta. Entre ou recupere a senha.",
    ],
    [409, "SLUG_ALREADY_TAKEN", "Este endereço já está em uso. Escolha outro."],
    [422, "VALIDATION_ERROR", "Escolha uma senha menos comum."],
    [
      429,
      "RATE_LIMITED",
      "Muitas tentativas. Aguarde alguns minutos e tente de novo.",
    ],
    [
      502,
      "UPSTREAM_UNAVAILABLE",
      "Não foi possível criar a conta. Tente novamente.",
    ],
  ])("explica a recusa %i %s", async (status, code, message) => {
    answerWith(status, errorBody(code));
    renderForm();
    fillAndSubmit();

    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("mostra e oculta a senha por um botão nativo", () => {
    renderForm();
    fireEvent.click(screen.getByRole("button", { name: "Mostrar senha" }));

    expect(
      screen.getByRole("button", { name: "Ocultar senha" }),
    ).toBeInTheDocument();
  });

  it("não oferece cadastro com Google", () => {
    renderForm();
    expect(screen.queryByText(/Google/)).not.toBeInTheDocument();
  });
});
