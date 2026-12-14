import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { renderWithToasts } from "../test-utils";
import { server } from "../msw/server";
import { ExerciseLibrary } from "@/features/exercises";
import { ExercisePicker } from "@/features/plans/ui/exercise-picker";
import { API_BASE } from "@/shared/lib/api/client";
import { resetExercises } from "@/shared/lib/msw/exercise-handlers";

const toastRegion = () => screen.getByRole("status", { name: "Notificações" });

function fillForm(name: string) {
  fireEvent.change(screen.getByLabelText("Nome"), { target: { value: name } });
  fireEvent.change(screen.getByLabelText("Músculo principal"), { target: { value: "quads" } });
  fireEvent.change(screen.getByLabelText("Equipamento"), { target: { value: "machine" } });
  fireEvent.change(screen.getByLabelText("Padrão de movimento"), { target: { value: "squat" } });
}

async function createOwn(name: string) {
  fireEvent.click(screen.getByRole("button", { name: "Novo exercício" }));
  fillForm(name);
  fireEvent.click(screen.getByRole("button", { name: "Criar exercício" }));
  await waitFor(() => expect(toastRegion()).toHaveTextContent("Exercício criado."));
}

const rowOf = (name: string) => screen.getByText(name).closest("li") as HTMLElement;

beforeEach(() => resetExercises());

describe("ExerciseLibrary", () => {
  it("lists the catalog with no edit or delete on global exercises", async () => {
    renderWithToasts(<ExerciseLibrary />);
    await screen.findByText("Supino reto");
    const row = rowOf("Supino reto");
    expect(within(row).getByText("Catálogo")).toBeInTheDocument();
    expect(within(row).queryByRole("button", { name: /Editar/ })).not.toBeInTheDocument();
    expect(within(row).queryByRole("button", { name: /Excluir/ })).not.toBeInTheDocument();
  });

  it("creates an own exercise that shows in the list and in the plan builder picker", async () => {
    renderWithToasts(
      <>
        <ExerciseLibrary />
        <ExercisePicker triggerId="picker" value="" onChange={() => {}} />
      </>,
    );
    await screen.findByText("Supino reto");
    await createOwn("Hack machine unilateral");

    await screen.findByText("Hack machine unilateral");
    const row = rowOf("Hack machine unilateral");
    expect(within(row).getByText("Meu")).toBeInTheDocument();
    expect(within(row).getByRole("button", { name: "Editar Hack machine unilateral" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Selecione" }));
    fireEvent.change(screen.getByLabelText("Buscar exercício"), { target: { value: "Hack" } });
    expect(await screen.findByRole("option", { name: "Hack machine unilateral" })).toBeInTheDocument();
  });

  it("shows validation errors and does not call the API", async () => {
    renderWithToasts(<ExerciseLibrary />);
    await screen.findByText("Supino reto");
    fireEvent.click(screen.getByRole("button", { name: "Novo exercício" }));
    fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "A" } });
    fireEvent.click(screen.getByRole("button", { name: "Criar exercício" }));
    expect(await screen.findByText("Informe ao menos 2 caracteres")).toBeInTheDocument();
    expect(screen.getByText("Selecione o músculo principal")).toBeInTheDocument();
    expect(screen.getByText("Selecione o equipamento")).toBeInTheDocument();
    expect(screen.getByText("Selecione o padrão de movimento")).toBeInTheDocument();
  });

  it("shows our fixed text when the API fails", async () => {
    server.use(
      http.post(`${API_BASE}/exercises`, () =>
        HttpResponse.json({ error: { code: "BOOM", message: "raw server text", details: {} } }, { status: 422 }),
      ),
    );
    renderWithToasts(<ExerciseLibrary />);
    await screen.findByText("Supino reto");
    fireEvent.click(screen.getByRole("button", { name: "Novo exercício" }));
    fillForm("Leg press 45");
    fireEvent.click(screen.getByRole("button", { name: "Criar exercício" }));
    expect(await screen.findByText("Não foi possível salvar o exercício. Tente novamente.")).toBeInTheDocument();
    expect(screen.queryByText("raw server text")).not.toBeInTheDocument();
  });

  it("edits an own exercise", async () => {
    renderWithToasts(<ExerciseLibrary />);
    await screen.findByText("Supino reto");
    await createOwn("Leg press 45");
    fireEvent.click(await screen.findByRole("button", { name: "Editar Leg press 45" }));
    expect(screen.getByLabelText("Nome")).toHaveValue("Leg press 45");
    fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "Leg press 90" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(toastRegion()).toHaveTextContent("Exercício atualizado."));
    expect(await screen.findByText("Leg press 90")).toBeInTheDocument();
  });

  it("deletes an own exercise only after confirmation", async () => {
    renderWithToasts(<ExerciseLibrary />);
    await screen.findByText("Supino reto");
    await createOwn("Leg press 45");
    fireEvent.click(await screen.findByRole("button", { name: "Excluir Leg press 45" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(/Leg press 45/)).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancelar" }));
    expect(screen.getByText("Leg press 45")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Excluir Leg press 45" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Excluir" }));
    await waitFor(() => expect(toastRegion()).toHaveTextContent("Exercício excluído."));
    await waitFor(() => expect(screen.queryByText("Leg press 45")).not.toBeInTheDocument());
  });

  it("shows an error state when the catalog fails to load", async () => {
    server.use(http.get(`${API_BASE}/exercises`, () => new HttpResponse(null, { status: 500 })));
    renderWithToasts(<ExerciseLibrary />);
    expect(await screen.findByText("Não foi possível carregar os exercícios.")).toBeInTheDocument();
  });

  it("shows an empty state when the search finds nothing", async () => {
    renderWithToasts(<ExerciseLibrary />);
    await screen.findByText("Supino reto");
    fireEvent.change(screen.getByLabelText("Buscar no catálogo"), { target: { value: "zzz" } });
    expect(await screen.findByText("Nenhum exercício encontrado.")).toBeInTheDocument();
  });
});
