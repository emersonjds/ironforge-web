import { afterEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { renderWithProviders } from "../test-utils";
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
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: "Ana Personal" }));

    const goalSelect = await screen.findByLabelText("Objetivo");
    fireEvent.change(goalSelect, { target: { value: "cutting" } });

    fireEvent.click(screen.getByRole("button", { name: /salvar alterações/i }));

    await screen.findByText(/alterações salvas/i);

    fireEvent.click(screen.getByRole("button", { name: /^fechar$/i }));

    await waitFor(() => {
      const row = screen.getByText("Ana Personal").closest("tr");
      expect(row).toHaveTextContent("Cutting");
    });
  });

  it("remove um aluno via DELETE após confirmação", async () => {
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: /remover ana personal/i }));

    const confirmDialog = await screen.findByRole("heading", { name: /remover aluno/i });
    expect(confirmDialog).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^remover$/i }));

    await waitFor(() => {
      expect(screen.queryByText("Ana Personal")).not.toBeInTheDocument();
    });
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
