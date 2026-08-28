import { afterEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "../msw/server";
import { renderWithProviders, renderWithToasts } from "../test-utils";
import { API_BASE } from "@/shared/lib/api/client";
import { StudentsScreen } from "@/features/students";
import { resetAthletes } from "@/shared/lib/msw/handlers";

afterEach(() => {
  resetAthletes();
});

describe("Students row operations (integração MSW)", () => {
  it("abre o modal ao clicar no nome do aluno", async () => {
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: "Ana Personal" }));

    expect(screen.getByRole("dialog", { name: /perfil do aluno/i })).toBeVisible();
  });

  it("abre o modal pelo lápis da coluna de ações", async () => {
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: /ver e editar ana personal/i }));

    expect(screen.getByRole("dialog", { name: /perfil do aluno/i })).toBeVisible();
  });

  it("fecha o modal com o botão fechar", async () => {
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: "Ana Personal" }));
    expect(screen.getByRole("dialog")).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: /^fechar$/i }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("edita o objetivo de um aluno via PATCH e a tabela reflete a mudança", async () => {
    renderWithToasts(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: "Ana Personal" }));

    const goalSelect = await screen.findByLabelText("Objetivo");
    fireEvent.change(goalSelect, { target: { value: "cutting" } });

    fireEvent.click(screen.getByRole("button", { name: /salvar alterações/i }));

    const toastRegion = await screen.findByRole("status", { name: "Notificações" });
    expect(within(toastRegion).getByText(/alterações salvas/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^fechar$/i }));

    await waitFor(() => {
      const row = screen.getByText("Ana Personal").closest("tr");
      expect(row).toHaveTextContent("Cutting");
    });
  });

  it("mostra erro inline e mantém o drawer aberto quando o PATCH falha", async () => {
    server.use(http.patch(`${API_BASE}/athletes/:id`, () => new HttpResponse(null, { status: 500 })));

    renderWithToasts(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: "Ana Personal" }));
    await screen.findByLabelText("Objetivo");

    fireEvent.click(screen.getByRole("button", { name: /salvar alterações/i }));

    const drawer = await screen.findByRole("dialog", { name: /perfil do aluno/i });
    expect(await within(drawer).findByRole("alert")).toHaveTextContent(
      /não foi possível salvar\. tente novamente\./i,
    );
    expect(drawer).toBeVisible();
    expect(screen.getByRole("status", { name: "Notificações" })).toBeEmptyDOMElement();
  });

  it("remove um aluno via DELETE após confirmação e mostra um toast de sucesso", async () => {
    renderWithToasts(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: /remover ana personal/i }));

    const confirmDialog = await screen.findByRole("heading", { name: /remover aluno/i });
    expect(confirmDialog).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^remover$/i }));

    await waitFor(() => {
      expect(screen.queryByText("Ana Personal")).not.toBeInTheDocument();
    });

    const toastRegion = await screen.findByRole("status", { name: "Notificações" });
    expect(within(toastRegion).getByText("Aluno removido.")).toBeInTheDocument();
  });

  it("mostra erro inline e mantém o modal aberto quando a remoção falha", async () => {
    server.use(http.delete(`${API_BASE}/athletes/:id`, () => new HttpResponse(null, { status: 500 })));

    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: /remover ana personal/i }));
    await screen.findByRole("heading", { name: /remover aluno/i });

    fireEvent.click(screen.getByRole("button", { name: /^remover$/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/não foi possível remover\. tente novamente\./i);
    expect(screen.getByRole("heading", { name: /remover aluno/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ana Personal" })).toBeInTheDocument();
  });

  it("cancelar a remoção mantém o aluno na lista", async () => {
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: /remover ana personal/i }));
    await screen.findByRole("heading", { name: /remover aluno/i });

    fireEvent.click(screen.getByRole("button", { name: /cancelar/i }));

    expect(screen.getByText("Ana Personal")).toBeInTheDocument();
  });
});
