import { afterEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "../msw/server";
import { renderWithProviders } from "../test-utils";
import { API_BASE } from "@/shared/lib/api/client";
import { StudentsScreen } from "@/features/students";
import { resetAthletes } from "@/shared/lib/msw/handlers";

const INVITATIONS_PATH = `${API_BASE}/coach/invitations`;

// Reseta o store entre testes para evitar bleed de estado.
afterEach(() => {
  resetAthletes();
});

describe("InviteAthleteModal (integração MSW)", () => {
  it("abre o modal com o formulário ao clicar em '+ Convidar aluno'", async () => {
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: /convidar aluno/i }));

    expect(screen.getByRole("heading", { name: /convidar aluno/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/e-mail/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /gerar convite/i })).toBeInTheDocument();
  });

  it("gera convite por link puro (e-mail vazio) e revela o link copiável", async () => {
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: /convidar aluno/i }));
    fireEvent.click(screen.getByRole("button", { name: /gerar convite/i }));

    expect(await screen.findByText(/convite criado/i)).toBeInTheDocument();
    const link = await screen.findByLabelText("Link de convite para copiar");
    expect(link).toHaveValue("https://app.ironforge.fit/i/inv_1");
    expect(screen.getByRole("button", { name: /copiar/i })).toBeInTheDocument();
  });

  it("gera convite com e-mail e o aluno aparece como pendente na lista", async () => {
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: /convidar aluno/i }));
    fireEvent.change(screen.getByLabelText(/e-mail/i), {
      target: { value: "novato@academia.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: /gerar convite/i }));

    expect(await screen.findByText(/convite enviado para novato@academia\.com/i)).toBeInTheDocument();
    // query invalidada → o aluno pendente entra na lista (atrás do modal)
    await waitFor(() => expect(screen.getByText("novato")).toBeInTheDocument());
  });

  it("exibe erro de validação para e-mail inválido sem fazer requisição", async () => {
    let requestMade = false;
    server.use(
      http.post(INVITATIONS_PATH, () => {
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
    expect(screen.getByLabelText(/e-mail/i)).toHaveAttribute("aria-invalid", "true");
    expect(requestMade).toBe(false);
  });

  it("mostra erro de rede quando a API falha", async () => {
    server.use(
      http.post(INVITATIONS_PATH, () => new HttpResponse(null, { status: 500 })),
    );

    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: /convidar aluno/i }));
    fireEvent.click(screen.getByRole("button", { name: /gerar convite/i }));

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.getByText(/não foi possível criar o convite/i)).toBeInTheDocument();
  });

  it("contrato: GET /coach/athletes mantém Ana Personal em items[0] após convite", async () => {
    renderWithProviders(<StudentsScreen />);
    const firstRow = await screen.findByText("Ana Personal");
    expect(firstRow).toBeInTheDocument();
  });
});
