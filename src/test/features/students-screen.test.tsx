import { describe, expect, it } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "../msw/server";
import { renderWithProviders } from "../test-utils";
import { API_BASE } from "@/shared/lib/api/client";
import { StudentsScreen } from "@/features/students";

const PATH = `${API_BASE}/coach/athletes`;

describe("StudentsScreen (integração MSW)", () => {
  it("mostra loading e depois a lista de alunos", async () => {
    renderWithProviders(<StudentsScreen />);
    expect(screen.getByRole("status")).toHaveTextContent(/carregando/i);

    expect(await screen.findByText("Ana Personal")).toBeInTheDocument();
    expect(screen.getByText("Bruno Aluno")).toBeInTheDocument();
  });

  it("mostra estado vazio quando o coach não tem alunos", async () => {
    server.use(http.get(PATH, () => HttpResponse.json({ items: [], nextCursor: null })));
    renderWithProviders(<StudentsScreen />);
    expect(await screen.findByText(/nenhum aluno ainda/i)).toBeInTheDocument();
  });

  it("mostra erro com botão de retry quando a API falha", async () => {
    server.use(http.get(PATH, () => new HttpResponse(null, { status: 500 })));
    renderWithProviders(<StudentsScreen />);
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /tentar de novo/i })).toBeInTheDocument();
  });

  it("filtra por busca de nome", async () => {
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "carla" } });

    expect(screen.getByText("Carla Inácio")).toBeInTheDocument();
    expect(screen.queryByText("Ana Personal")).not.toBeInTheDocument();
  });

  it("filtra por chip 'Sem plano'", async () => {
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: "Sem plano" }));

    expect(screen.getByText("Bruno Aluno")).toBeInTheDocument();
    expect(screen.queryByText("Ana Personal")).not.toBeInTheDocument();
    expect(screen.queryByText("Carla Inácio")).not.toBeInTheDocument();
  });

  it("'Limpar filtros' restaura a lista", async () => {
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "zzz" } });
    expect(await screen.findByText(/nenhum aluno corresponde/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /limpar filtros/i }));
    expect(screen.queryByText(/nenhum aluno corresponde/i)).not.toBeInTheDocument();
    expect(screen.getByText("Ana Personal")).toBeInTheDocument();
  });
});
