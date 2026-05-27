import { afterEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "../msw/server";
import { renderWithProviders } from "../test-utils";
import { API_BASE } from "@/shared/lib/api/client";
import { PlansScreen } from "@/features/plans";
import { resetAthletes } from "@/shared/lib/msw/handlers";

// Reseta o store de alunos entre testes
afterEach(() => {
  resetAthletes();
});

describe("BulkAssignModal (integração MSW)", () => {
  it("abre a modal ao clicar em 'Enviar p/ turma'", async () => {
    renderWithProviders(<PlansScreen />);

    // aguarda os templates carregarem
    const enviarBtn = await screen.findAllByRole("button", { name: /enviar p\/ turma/i });
    expect(enviarBtn.length).toBeGreaterThan(0);

    fireEvent.click(enviarBtn[0]);

    // modal deve aparecer com role="dialog"
    const dialog = screen.getByRole("dialog", { name: /enviar p\/ turma/i });
    expect(dialog).toBeInTheDocument();
  });

  it("exibe somente alunos ativos na lista", async () => {
    // Override: inclui um aluno pendente que NÃO deve aparecer
    server.use(
      http.get(`${API_BASE}/coach/athletes`, () =>
        HttpResponse.json({
          items: [
            {
              athleteId: "ath_1",
              displayName: "Ana Personal",
              avatarUrl: null,
              goal: "hypertrophy",
              experienceLevel: "intermediate",
              relationStatus: "active",
              hasActivePlan: true,
              activePlanId: "t1",
              lastSessionAt: "2026-05-25T18:30:00.000Z",
            },
            {
              athleteId: "ath_pending",
              displayName: "Pendente Oculto",
              avatarUrl: null,
              goal: "cutting",
              experienceLevel: "beginner",
              relationStatus: "pending",
              hasActivePlan: false,
              activePlanId: null,
              lastSessionAt: null,
            },
          ],
          nextCursor: null,
        }),
      ),
    );

    renderWithProviders(<PlansScreen />);

    const enviarBtns = await screen.findAllByRole("button", { name: /enviar p\/ turma/i });
    fireEvent.click(enviarBtns[0]);

    // Ana (active) deve aparecer
    await screen.findByText("Ana Personal");

    // Pendente Oculto NÃO deve aparecer
    expect(screen.queryByText("Pendente Oculto")).not.toBeInTheDocument();
  });

  it("'Próximo' está desabilitado com 0 alunos selecionados", async () => {
    renderWithProviders(<PlansScreen />);

    const enviarBtns = await screen.findAllByRole("button", { name: /enviar p\/ turma/i });
    fireEvent.click(enviarBtns[0]);

    // aguarda carregamento dos alunos
    await screen.findByText("Ana Personal");

    const proximoBtn = screen.getByRole("button", { name: /próximo/i });
    expect(proximoBtn).toBeDisabled();
    expect(proximoBtn).toHaveAttribute("aria-disabled", "true");
  });

  it("avança para o passo 2 com alunos selecionados", async () => {
    renderWithProviders(<PlansScreen />);

    const enviarBtns = await screen.findAllByRole("button", { name: /enviar p\/ turma/i });
    fireEvent.click(enviarBtns[0]);

    // aguarda lista
    await screen.findByText("Ana Personal");

    // seleciona Ana Personal
    const anaCheckbox = screen.getByRole("checkbox", { name: /selecionar Ana Personal/i });
    fireEvent.click(anaCheckbox);

    // "Próximo" deve ficar habilitado
    const proximoBtn = screen.getByRole("button", { name: /próximo/i });
    expect(proximoBtn).not.toBeDisabled();

    // avança para step 2
    fireEvent.click(proximoBtn);

    // step 2: campos de configuração devem estar visíveis
    expect(screen.getByLabelText(/data de início/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/observações do coach/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /confirmar/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /voltar/i })).toBeInTheDocument();
  });

  it("confirma e exibe resultado com sucesso parcial (ath_3 falha)", async () => {
    renderWithProviders(<PlansScreen />);

    const enviarBtns = await screen.findAllByRole("button", { name: /enviar p\/ turma/i });
    fireEvent.click(enviarBtns[0]);

    // aguarda lista de alunos
    await screen.findByText("Ana Personal");

    // seleciona todos (Ana ath_1, Bruno ath_2, Carla ath_3)
    fireEvent.click(screen.getByRole("button", { name: /selecionar todos/i }));

    // avança para step 2
    fireEvent.click(screen.getByRole("button", { name: /próximo/i }));

    // confirma com data default
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /confirmar/i })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: /confirmar/i }));

    // aguarda resultados (step 3)
    // ath_1 e ath_2 devem ter sucesso (2 atribuídos)
    await screen.findByText(/2 alunos atribuídos com sucesso/i);

    // ath_3 (Carla Inácio) deve aparecer como falha
    await screen.findByText(/Carla Inácio/i);
    await screen.findByText(/Aluno já possui plano ativo/i);

    // "Concluir" disponível
    const concluirBtn = screen.getByRole("button", { name: /concluir/i });
    expect(concluirBtn).toBeInTheDocument();
  });

  it("fecha a modal ao clicar em 'Concluir' após atribuição", async () => {
    renderWithProviders(<PlansScreen />);

    const enviarBtns = await screen.findAllByRole("button", { name: /enviar p\/ turma/i });
    fireEvent.click(enviarBtns[0]);

    await screen.findByText("Ana Personal");

    // seleciona apenas Ana (ath_1 — não falha)
    fireEvent.click(screen.getByRole("checkbox", { name: /selecionar Ana Personal/i }));
    fireEvent.click(screen.getByRole("button", { name: /próximo/i }));
    fireEvent.click(screen.getByRole("button", { name: /confirmar/i }));

    // aguarda step 3
    await screen.findByText(/1 aluno atribuído com sucesso/i);

    // clica Concluir
    fireEvent.click(screen.getByRole("button", { name: /concluir/i }));

    // dialog some do DOM
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });
});
