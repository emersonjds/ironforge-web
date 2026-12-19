import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { delay, HttpResponse, http } from "msw";
import { afterEach, describe, expect, it } from "vitest";
import { StudentsScreen } from "@/features/students";
import { API_BASE } from "@/shared/lib/api/client";
import { resetAthletes } from "@/shared/lib/msw/handlers";
import { server } from "../msw/server";
import { renderWithProviders, renderWithToasts } from "../test-utils";

const INVITES_PATH = `${API_BASE}/athletes/invites`;

afterEach(() => {
  resetAthletes();
});

describe("InviteAthleteModal (integração MSW)", () => {
  it("abre o modal com o formulário ao clicar em '+ Convidar aluno'", async () => {
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: /convidar aluno/i }));

    expect(
      screen.getByRole("heading", { name: /convidar aluno/i }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/e-mail/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /gerar convite/i }),
    ).toBeInTheDocument();
  });

  it("gera convite por link puro (e-mail vazio) e revela o link copiável", async () => {
    renderWithToasts(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: /convidar aluno/i }));
    fireEvent.click(screen.getByRole("button", { name: /gerar convite/i }));

    expect(await screen.findByText(/convite criado/i)).toBeInTheDocument();
    const link = await screen.findByLabelText("Link de convite para copiar");
    expect(link).toHaveValue("https://app.ironforge.fit/i/inv_1");
    expect(screen.getByRole("button", { name: /copiar/i })).toBeInTheDocument();

    const toastRegion = screen.getByRole("status", { name: "Notificações" });
    expect(
      within(toastRegion).getByText("Convite criado."),
    ).toBeInTheDocument();
  });

  it("gera convite com e-mail e ele aparece na lista de convites pendentes", async () => {
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: /convidar aluno/i }));
    fireEvent.change(screen.getByLabelText(/e-mail/i), {
      target: { value: "novato@academia.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: /gerar convite/i }));

    expect(
      await screen.findByText(/convite criado para novato@academia\.com/i),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /convidar outro/i }));
    expect(await screen.findByText("novato@academia.com")).toBeInTheDocument();
  });

  it("revoga um convite pendente", async () => {
    renderWithToasts(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: /convidar aluno/i }));
    fireEvent.change(screen.getByLabelText(/e-mail/i), {
      target: { value: "revogar@academia.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: /gerar convite/i }));
    await screen.findByText(/convite criado/i);
    fireEvent.click(screen.getByRole("button", { name: /convidar outro/i }));

    const revokeButton = await screen.findByRole("button", {
      name: /revogar/i,
    });
    fireEvent.click(revokeButton);

    await waitFor(() => {
      expect(
        screen.queryByText("revogar@academia.com"),
      ).not.toBeInTheDocument();
    });

    expect(await screen.findByText("Convite revogado.")).toBeInTheDocument();
  });

  it("mostra um toast de erro quando a revogação falha, sem removê-la da lista (era silenciosa)", async () => {
    renderWithToasts(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: /convidar aluno/i }));
    fireEvent.change(screen.getByLabelText(/e-mail/i), {
      target: { value: "falha-revogar@academia.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: /gerar convite/i }));
    await screen.findByText(/convite criado/i);
    fireEvent.click(screen.getByRole("button", { name: /convidar outro/i }));

    server.use(
      http.delete(
        `${INVITES_PATH}/:id`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );

    const revokeButton = await screen.findByRole("button", {
      name: /revogar/i,
    });
    fireEvent.click(revokeButton);

    expect(
      await screen.findByText(
        /não foi possível revogar o convite\. tente novamente\./i,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("falha-revogar@academia.com")).toBeInTheDocument();
  });

  it("trava só o convite em revogação, mantendo os demais clicáveis", async () => {
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: /convidar aluno/i }));
    fireEvent.change(screen.getByLabelText(/e-mail/i), {
      target: { value: "primeiro@academia.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: /gerar convite/i }));
    await screen.findByText(/convite criado/i);
    fireEvent.click(screen.getByRole("button", { name: /convidar outro/i }));

    fireEvent.change(screen.getByLabelText(/e-mail/i), {
      target: { value: "segundo@academia.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: /gerar convite/i }));
    await screen.findByText(/convite criado/i);
    fireEvent.click(screen.getByRole("button", { name: /convidar outro/i }));

    const revokeButtons = await screen.findAllByRole("button", {
      name: /revogar/i,
    });
    fireEvent.click(revokeButtons[0]);

    expect(revokeButtons[0]).toBeDisabled();
    expect(revokeButtons[0]).toHaveTextContent("Revogando…");
    expect(revokeButtons[1]).toBeEnabled();
    expect(revokeButtons[1]).toHaveTextContent("Revogar");

    await waitFor(() => expect(revokeButtons[0]).not.toBeInTheDocument());
  });

  it("confirma com toast o convite enviado por e-mail", async () => {
    renderWithToasts(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: /convidar aluno/i }));
    fireEvent.change(screen.getByLabelText(/e-mail/i), {
      target: { value: "toast@academia.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: /gerar convite/i }));

    const toastRegion = await screen.findByRole("status", {
      name: "Notificações",
    });
    expect(
      await within(toastRegion).findByText("Convite enviado."),
    ).toBeInTheDocument();
  });

  it("desabilita o gerar convite com rótulo de progresso enquanto cria", async () => {
    server.use(http.post(INVITES_PATH, () => delay("infinite")));

    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: /convidar aluno/i }));
    fireEvent.click(screen.getByRole("button", { name: /gerar convite/i }));

    expect(
      await screen.findByRole("button", { name: "Gerando…" }),
    ).toBeDisabled();
  });

  it("exibe conflito quando o e-mail já tem convite pendente", async () => {
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: /convidar aluno/i }));
    fireEvent.change(screen.getByLabelText(/e-mail/i), {
      target: { value: "duplicado@academia.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: /gerar convite/i }));
    await screen.findByText(/convite criado/i);
    fireEvent.click(screen.getByRole("button", { name: /convidar outro/i }));

    fireEvent.change(screen.getByLabelText(/e-mail/i), {
      target: { value: "duplicado@academia.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: /gerar convite/i }));

    expect(
      await screen.findByText(/já existe um convite pendente/i),
    ).toBeInTheDocument();
  });

  it("exibe erro de validação para e-mail inválido sem fazer requisição", async () => {
    let requestMade = false;
    server.use(
      http.post(INVITES_PATH, () => {
        requestMade = true;
        return HttpResponse.json({}, { status: 201 });
      }),
    );

    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: /convidar aluno/i }));
    fireEvent.change(screen.getByLabelText(/e-mail/i), {
      target: { value: "não-é-um-email" },
    });
    fireEvent.click(screen.getByRole("button", { name: /gerar convite/i }));

    expect(screen.getByText(/e-mail inválido/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/e-mail/i)).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(requestMade).toBe(false);
  });

  it("envia o WhatsApp do aluno junto com o convite", async () => {
    let sentBody: unknown;
    server.use(
      http.post(INVITES_PATH, async ({ request }) => {
        sentBody = await request.json();
        return HttpResponse.json(
          {
            id: "inv_9",
            token: "inv_9",
            deepLink: "https://app.ironforge.fit/i/inv_9",
            email: null,
            phone: "5511987654321",
            expiresAt: "2026-12-26T10:00:00.000Z",
          },
          { status: 201 },
        );
      }),
    );

    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: /convidar aluno/i }));
    const phoneInput = screen.getByLabelText(/whatsapp do aluno/i);
    expect(phoneInput).toHaveAttribute("type", "tel");
    expect(phoneInput).toHaveAttribute("autocomplete", "tel");
    fireEvent.change(phoneInput, { target: { value: "(11) 98765-4321" } });
    fireEvent.click(screen.getByRole("button", { name: /gerar convite/i }));

    expect(await screen.findByText(/convite criado/i)).toBeInTheDocument();
    expect(sentBody).toEqual({ phone: "(11) 98765-4321" });
  });

  it("número sem DDD não chega na API", async () => {
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: /convidar aluno/i }));
    fireEvent.change(screen.getByLabelText(/whatsapp do aluno/i), {
      target: { value: "98765-4321" },
    });
    fireEvent.click(screen.getByRole("button", { name: /gerar convite/i }));

    expect(screen.getByText("Confira o número com DDD.")).toBeInTheDocument();
  });

  it("mostra 'Confira o número com DDD.' quando a API recusa o telefone", async () => {
    server.use(
      http.post(INVITES_PATH, () =>
        HttpResponse.json(
          { error: { code: "VALIDATION_ERROR", message: "phone" } },
          { status: 422 },
        ),
      ),
    );

    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: /convidar aluno/i }));
    fireEvent.change(screen.getByLabelText(/whatsapp do aluno/i), {
      target: { value: "(11) 98765-4321" },
    });
    fireEvent.click(screen.getByRole("button", { name: /gerar convite/i }));

    expect(
      await screen.findByText("Confira o número com DDD."),
    ).toBeInTheDocument();
  });

  it("mostra erro de rede quando a API falha", async () => {
    server.use(
      http.post(INVITES_PATH, () => new HttpResponse(null, { status: 500 })),
    );

    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: /convidar aluno/i }));
    fireEvent.click(screen.getByRole("button", { name: /gerar convite/i }));

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(
      screen.getByText(/não foi possível criar o convite/i),
    ).toBeInTheDocument();
  });
});
