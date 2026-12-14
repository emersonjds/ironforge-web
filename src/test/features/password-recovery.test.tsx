import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";
import { API_BASE } from "@/shared/lib/api/client";
import { server } from "../msw/server";
import { renderWithProviders } from "../test-utils";

const push = vi.fn();
let searchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  useSearchParams: () => searchParams,
}));

afterEach(() => {
  push.mockClear();
  searchParams = new URLSearchParams();
});

function fillEmail(value: string) {
  fireEvent.change(screen.getByLabelText(/e-mail/i), { target: { value } });
}

describe("recuperação de senha", () => {
  it("aceita o pedido sem revelar se a conta existe", async () => {
    const bodies: unknown[] = [];
    server.use(
      http.post(`${API_BASE}/auth/forgot-password`, async ({ request }) => {
        bodies.push(await request.json());

        return new HttpResponse(null, { status: 202 });
      }),
    );

    renderWithProviders(<ForgotPasswordForm />);
    fillEmail("ninguem@ironforge.test");
    fireEvent.click(screen.getByRole("button", { name: /enviar link/i }));

    expect(await screen.findByText(/link a caminho/i)).toBeInTheDocument();
    expect(bodies).toEqual([{ email: "ninguem@ironforge.test" }]);
    // A different message for a missing account would turn this form into an
    // account enumerator, undoing what the server refuses to reveal.
    expect(
      screen.queryByText(/não encontrad|não existe|inválid/i),
    ).not.toBeInTheDocument();
  });

  it("mostra a mesma confirmação para uma conta que existe", async () => {
    server.use(
      http.post(
        `${API_BASE}/auth/forgot-password`,
        () => new HttpResponse(null, { status: 202 }),
      ),
    );

    renderWithProviders(<ForgotPasswordForm />);
    fillEmail("personal@ironforge.test");
    fireEvent.click(screen.getByRole("button", { name: /enviar link/i }));

    expect(await screen.findByText(/link a caminho/i)).toBeInTheDocument();
  });

  it("não envia e-mail malformado para a API", async () => {
    const calls = vi.fn();
    server.use(
      http.post(`${API_BASE}/auth/forgot-password`, () => {
        calls();

        return new HttpResponse(null, { status: 202 });
      }),
    );

    renderWithProviders(<ForgotPasswordForm />);
    fillEmail("sem-arroba");
    fireEvent.click(screen.getByRole("button", { name: /enviar link/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /e-mail válido/i,
    );
    expect(calls).not.toHaveBeenCalled();
  });

  it("avisa sem detalhe de servidor quando o envio falha", async () => {
    server.use(
      http.post(`${API_BASE}/auth/forgot-password`, () =>
        HttpResponse.json(
          {
            error: {
              code: "SMTP_DOWN",
              message: "relay 10.0.0.4 refused",
              details: {},
            },
          },
          { status: 500 },
        ),
      ),
    );

    renderWithProviders(<ForgotPasswordForm />);
    fillEmail("personal@ironforge.test");
    fireEvent.click(screen.getByRole("button", { name: /enviar link/i }));

    expect(await screen.findByText(/tente de novo/i)).toBeInTheDocument();
    expect(screen.queryByText(/10\.0\.0\.4|SMTP_DOWN/)).not.toBeInTheDocument();
  });

  it("recusa o endereço sem token antes de pedir qualquer senha", () => {
    renderWithProviders(<ResetPasswordForm />);

    expect(screen.getByText(/link incompleto/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/nova senha/i)).not.toBeInTheDocument();
  });

  it("redefine a senha e avisa que as sessões abertas caíram", async () => {
    searchParams = new URLSearchParams("token=tok-valido");
    const bodies: unknown[] = [];
    server.use(
      http.post(`${API_BASE}/auth/reset-password`, async ({ request }) => {
        bodies.push(await request.json());

        return new HttpResponse(null, { status: 204 });
      }),
    );

    renderWithProviders(<ResetPasswordForm />);
    fireEvent.change(screen.getByLabelText(/^nova senha/i), {
      target: { value: "senha-nova-123" },
    });
    fireEvent.change(screen.getByLabelText(/repetir a nova senha/i), {
      target: { value: "senha-nova-123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /salvar nova senha/i }));

    expect(await screen.findByText(/senha alterada/i)).toBeInTheDocument();
    expect(bodies).toEqual([
      { token: "tok-valido", password: "senha-nova-123" },
    ]);
  });

  it("não envia nada quando a confirmação não confere", async () => {
    searchParams = new URLSearchParams("token=tok-valido");
    const calls = vi.fn();
    server.use(
      http.post(`${API_BASE}/auth/reset-password`, () => {
        calls();

        return new HttpResponse(null, { status: 204 });
      }),
    );

    renderWithProviders(<ResetPasswordForm />);
    fireEvent.change(screen.getByLabelText(/^nova senha/i), {
      target: { value: "senha-nova-123" },
    });
    fireEvent.change(screen.getByLabelText(/repetir a nova senha/i), {
      target: { value: "outra-senha-123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /salvar nova senha/i }));

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(/não conferem/i),
    );
    expect(calls).not.toHaveBeenCalled();
  });

  it.each([
    ["RESET_TOKEN_EXPIRED", /expirou/i],
    ["INVALID_RESET_TOKEN", /não vale mais/i],
  ])(
    "explica o token recusado com código %s e oferece pedir outro",
    async (code, expected) => {
      searchParams = new URLSearchParams("token=tok-ruim");
      server.use(
        http.post(`${API_BASE}/auth/reset-password`, () =>
          HttpResponse.json(
            { error: { code, message: "server detail", details: {} } },
            { status: 400 },
          ),
        ),
      );

      renderWithProviders(<ResetPasswordForm />);
      fireEvent.change(screen.getByLabelText(/^nova senha/i), {
        target: { value: "senha-nova-123" },
      });
      fireEvent.change(screen.getByLabelText(/repetir a nova senha/i), {
        target: { value: "senha-nova-123" },
      });
      fireEvent.click(
        screen.getByRole("button", { name: /salvar nova senha/i }),
      );

      expect(await screen.findByText(expected)).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: /pedir um novo link/i }),
      ).toHaveAttribute("href", "/forgot-password");
      expect(screen.queryByText(/server detail/)).not.toBeInTheDocument();
    },
  );

  it.each([
    [
      "an unknown API code",
      () =>
        HttpResponse.json(
          { error: { code: "BOOM", message: "boom", details: {} } },
          { status: 500 },
        ),
    ],
    ["a network failure", () => HttpResponse.error()],
  ])("shows the generic retry message on %s", async (_label, respond) => {
    searchParams = new URLSearchParams("token=tok-valido");
    server.use(http.post(`${API_BASE}/auth/reset-password`, respond));

    renderWithProviders(<ResetPasswordForm />);
    fireEvent.change(screen.getByLabelText(/^nova senha/i), {
      target: { value: "senha-nova-123" },
    });
    fireEvent.change(screen.getByLabelText(/repetir a nova senha/i), {
      target: { value: "senha-nova-123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /salvar nova senha/i }));

    expect(
      await screen.findByText(
        "Não foi possível redefinir agora. Tente de novo em instantes.",
      ),
    ).toBeInTheDocument();
  });

  it("flags a short password, toggles visibility and goes to sign-in after success", async () => {
    searchParams = new URLSearchParams("token=tok-valido");
    server.use(
      http.post(
        `${API_BASE}/auth/reset-password`,
        () => new HttpResponse(null, { status: 204 }),
      ),
    );

    renderWithProviders(<ResetPasswordForm />);
    const password = screen.getByLabelText(/^nova senha/i);
    fireEvent.change(password, { target: { value: "curta" } });
    fireEvent.click(screen.getByRole("button", { name: /salvar nova senha/i }));

    await waitFor(() =>
      expect(password).toHaveAttribute("aria-invalid", "true"),
    );
    expect(password).toHaveAttribute("aria-describedby", "password-error");

    fireEvent.click(screen.getByRole("button", { name: "Mostrar senha" }));
    expect(password).toHaveAttribute("type", "text");
    expect(screen.getByLabelText(/repetir a nova senha/i)).toHaveAttribute(
      "type",
      "text",
    );
    fireEvent.click(screen.getByRole("button", { name: "Ocultar senha" }));
    expect(password).toHaveAttribute("type", "password");

    fireEvent.change(password, { target: { value: "senha-nova-123" } });
    fireEvent.change(screen.getByLabelText(/repetir a nova senha/i), {
      target: { value: "senha-nova-123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /salvar nova senha/i }));

    fireEvent.click(
      await screen.findByRole("button", { name: "Ir para o login" }),
    );
    expect(push).toHaveBeenCalledWith("/signin");
  });
});
