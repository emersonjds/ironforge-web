import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { delay, HttpResponse, http } from "msw";
import { afterEach, describe, expect, it } from "vitest";
import { StudentsScreen } from "@/features/students";
import { API_BASE } from "@/shared/lib/api/client";
import { resetAthletes } from "@/shared/lib/msw/handlers";
import { server } from "../msw/server";
import { renderWithProviders, renderWithToasts } from "../test-utils";

afterEach(() => {
  resetAthletes();
});

describe("Students row operations (integração MSW)", () => {
  it("o nome do aluno linka para a página do aluno", async () => {
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    expect(screen.getByRole("link", { name: "Ana Personal" })).toHaveAttribute(
      "href",
      "/students/ath_1",
    );
  });

  it("o lápis da coluna de ações linka para a página do aluno", async () => {
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    expect(
      screen.getByRole("link", { name: /ver e editar ana personal/i }),
    ).toHaveAttribute("href", "/students/ath_1");
  });

  it("remove um aluno via DELETE após confirmação e mostra um toast de sucesso", async () => {
    renderWithToasts(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(
      screen.getByRole("button", { name: /remover ana personal/i }),
    );

    const confirmDialog = await screen.findByRole("heading", {
      name: /remover aluno/i,
    });
    expect(confirmDialog).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^remover$/i }));

    await waitFor(() => {
      expect(screen.queryByText("Ana Personal")).not.toBeInTheDocument();
    });

    const toastRegion = await screen.findByRole("status", {
      name: "Notificações",
    });
    expect(
      within(toastRegion).getByText("Aluno removido."),
    ).toBeInTheDocument();
  });

  it("mostra erro inline e mantém o modal aberto quando a remoção falha", async () => {
    server.use(
      http.delete(
        `${API_BASE}/athletes/:id`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );

    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(
      screen.getByRole("button", { name: /remover ana personal/i }),
    );
    await screen.findByRole("heading", { name: /remover aluno/i });

    fireEvent.click(screen.getByRole("button", { name: /^remover$/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /não foi possível remover\. tente novamente\./i,
    );
    expect(
      screen.getByRole("heading", { name: /remover aluno/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Ana Personal" }),
    ).toBeInTheDocument();
  });

  it("desabilita a confirmação com rótulo de progresso enquanto remove", async () => {
    server.use(
      http.delete(`${API_BASE}/athletes/:id`, () => delay("infinite")),
    );

    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(
      screen.getByRole("button", { name: /remover ana personal/i }),
    );
    await screen.findByRole("heading", { name: /remover aluno/i });
    fireEvent.click(screen.getByRole("button", { name: /^remover$/i }));

    expect(
      await screen.findByRole("button", { name: "Removendo…" }),
    ).toBeDisabled();
    expect(screen.getByRole("button", { name: /cancelar/i })).toBeDisabled();
  });

  it("cancelar a remoção mantém o aluno na lista", async () => {
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(
      screen.getByRole("button", { name: /remover ana personal/i }),
    );
    await screen.findByRole("heading", { name: /remover aluno/i });

    fireEvent.click(screen.getByRole("button", { name: /cancelar/i }));

    expect(screen.getByText("Ana Personal")).toBeInTheDocument();
  });
});
