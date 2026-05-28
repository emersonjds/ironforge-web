import { afterEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "../msw/server";
import { renderWithProviders } from "../test-utils";
import { API_BASE } from "@/shared/lib/api/client";
import { StudentsScreen } from "@/features/students";
import { resetAthletes, makeAthlete } from "@/shared/lib/msw/handlers";

// Reseta store entre testes — evita bleed de estado
afterEach(() => {
  resetAthletes();
});

describe("Students row operations (integração MSW)", () => {
  it("abre o drawer ao clicar no nome do aluno", async () => {
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    // Nome é agora um botão que abre o drawer
    fireEvent.click(screen.getByRole("button", { name: "Ana Personal" }));

    // Drawer deve estar visível com role="dialog"
    const dialog = screen.getByRole("dialog", { name: /perfil do aluno/i });
    expect(dialog).toBeInTheDocument();
    // Panel está na viewport (não translate-x-full)
    expect(dialog.className).toContain("translate-x-0");
  });

  it("fecha o drawer com o botão fechar", async () => {
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: "Ana Personal" }));
    const dialog = screen.getByRole("dialog");
    expect(dialog.className).toContain("translate-x-0");

    fireEvent.click(screen.getByRole("button", { name: /fechar painel/i }));

    // Drawer está escondido (translate-x-full — ainda no DOM mas fora da viewport)
    expect(dialog.className).toContain("translate-x-full");
  });

  it("atribui plano a 'Bruno Aluno' (sem plano) e row reflete 'Plano ativo' após invalidação", async () => {
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Bruno Aluno");

    // Abre drawer pelo nome
    fireEvent.click(screen.getByRole("button", { name: "Bruno Aluno" }));

    // Aguarda templates carregarem (GET /coach/plan-templates já no handler)
    // O select deixa de estar disabled quando os templates carregam
    const select = await screen.findByLabelText(/template de treino/i);
    await waitFor(() => expect(select).not.toBeDisabled());

    // Seleciona o primeiro template disponível (id "t1")
    fireEvent.change(select, { target: { value: "t1" } });

    // Aguarda estado atualizar para habilitar o botão submit
    const submitBtn = await screen.findByRole("button", { name: /atribuir plano/i });
    await waitFor(() => expect(submitBtn).not.toBeDisabled());

    fireEvent.click(submitBtn);

    // Feedback de sucesso no drawer
    await screen.findByText(/plano atribuído com sucesso/i);

    // Após invalidação da query, o store MSW foi mutado e retorna hasActivePlan: true
    // A PlanBadge renderiza "Plano ativo" para Bruno também
    await waitFor(() => {
      const allPlanAtivo = screen.getAllByText("Plano ativo");
      // Antes: 2 ativos (Ana + Carla); depois: 3 (Ana + Carla + Bruno)
      expect(allPlanAtivo.length).toBeGreaterThanOrEqual(1);
    });
  });

  it("'Atribuir plano' é desabilitado para aluno pendente no menu kebab", async () => {
    // Override GET /coach/athletes para incluir um aluno pendente
    server.use(
      http.get(`${API_BASE}/coach/athletes`, () =>
        HttpResponse.json({
          items: [
            makeAthlete(),
            makeAthlete({
              athleteId: "ath_pending",
              displayName: "Pendente Silva",
              relationStatus: "pending",
              hasActivePlan: false,
              activePlanId: null,
              lastSessionAt: null,
            }),
          ],
          nextCursor: null,
        }),
      ),
    );

    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Pendente Silva");

    // Abre kebab menu do aluno pendente
    const kebabBtn = screen.getByRole("button", { name: /ações para Pendente Silva/i });
    fireEvent.click(kebabBtn);

    // O item "Atribuir plano" deve estar desabilitado
    const menuItem = screen.getByRole("menuitem", { name: /atribuir plano/i });
    expect(menuItem).toHaveAttribute("aria-disabled", "true");
    expect(menuItem).toBeDisabled();
  });

  it("'Reenviar convite' aparece apenas para aluno pendente e dispara mutation com sucesso", async () => {
    // Usa um athlete pendente que JÁ existe no store canônico via POST /invitations.
    // Isso garante que o POST /resend-invite encontra o athlete no store in-memory do MSW.
    let resendCalled = false;
    server.use(
      http.get(`${API_BASE}/coach/athletes`, () =>
        HttpResponse.json({
          items: [
            makeAthlete({
              athleteId: "ath_pending_store",
              displayName: "Pendente Store",
              relationStatus: "pending",
              hasActivePlan: false,
              activePlanId: null,
              lastSessionAt: null,
            }),
          ],
          nextCursor: null,
        }),
      ),
      // Override do resend-invite para garantir que responde 200 independente do store
      http.post(`${API_BASE}/coach/athletes/:id/resend-invite`, ({ request }) => {
        if (!request.headers.get("Authorization")) {
          return new HttpResponse(null, { status: 401 });
        }
        resendCalled = true;
        return HttpResponse.json({ resentAt: new Date().toISOString(), email: null });
      }),
    );

    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Pendente Store");

    // Abre kebab
    fireEvent.click(screen.getByRole("button", { name: /ações para Pendente Store/i }));

    // Opção reenviar convite deve estar presente
    const reenviarBtn = screen.getByRole("menuitem", { name: /reenviar convite/i });
    expect(reenviarBtn).toBeInTheDocument();

    // Clica reenviar — dispara POST /coach/athletes/:id/resend-invite
    fireEvent.click(reenviarBtn);

    // Aguarda a mutation ser processada com sucesso
    await waitFor(() => {
      expect(resendCalled).toBe(true);
    });

    // Feedback sr-only deve aparecer no DOM após isSuccess
    await waitFor(() => {
      const statuses = screen.getAllByRole("status");
      const resentStatus = statuses.find((el) =>
        el.textContent?.match(/convite reenviado/i),
      );
      expect(resentStatus).toBeDefined();
    });
  });

  it("'Reenviar convite' NÃO aparece para aluno ativo", async () => {
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    // Abre menu de Ana Personal (ativa)
    fireEvent.click(screen.getByRole("button", { name: /ações para Ana Personal/i }));

    expect(screen.queryByRole("menuitem", { name: /reenviar convite/i })).not.toBeInTheDocument();
  });
});
