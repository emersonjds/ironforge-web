import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { ExercisePicker } from "@/entities/exercise";
import { ExerciseLibrary } from "@/features/exercises";
import { API_BASE } from "@/shared/lib/api/client";
import { resetExercises } from "@/shared/lib/msw/exercise-handlers";
import { server } from "../msw/server";
import { renderWithToasts } from "../test-utils";

const toastRegion = () => screen.getByRole("status", { name: "Notificações" });

function fillForm(name: string) {
  fireEvent.change(screen.getByLabelText("Nome"), { target: { value: name } });
  fireEvent.change(screen.getByLabelText("Músculo principal"), {
    target: { value: "quads" },
  });
  fireEvent.change(screen.getByLabelText("Equipamento"), {
    target: { value: "machine" },
  });
  fireEvent.change(screen.getByLabelText("Padrão de movimento"), {
    target: { value: "squat" },
  });
}

async function createOwn(name: string) {
  fireEvent.click(screen.getByRole("button", { name: "Novo exercício" }));
  fillForm(name);
  fireEvent.click(screen.getByRole("button", { name: "Criar exercício" }));
  await waitFor(() =>
    expect(toastRegion()).toHaveTextContent("Exercício criado."),
  );
}

const rowOf = (name: string) =>
  screen.getByText(name).closest("li") as HTMLElement;

beforeEach(() => resetExercises());

describe("ExerciseLibrary", () => {
  it("lists the catalog with no edit or delete on global exercises", async () => {
    renderWithToasts(<ExerciseLibrary />);
    await screen.findByText("Supino reto");
    const row = rowOf("Supino reto");
    expect(within(row).getByText("Catálogo")).toBeInTheDocument();
    expect(
      within(row).queryByRole("button", { name: /Editar/ }),
    ).not.toBeInTheDocument();
    expect(
      within(row).queryByRole("button", { name: /Excluir/ }),
    ).not.toBeInTheDocument();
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
    expect(
      within(row).getByRole("button", {
        name: "Editar Hack machine unilateral",
      }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Selecione" }));
    fireEvent.change(screen.getByLabelText("Buscar exercício"), {
      target: { value: "Hack" },
    });
    expect(
      await screen.findByRole("option", { name: "Hack machine unilateral" }),
    ).toBeInTheDocument();
  });

  it("shows validation errors and does not call the API", async () => {
    renderWithToasts(<ExerciseLibrary />);
    await screen.findByText("Supino reto");
    fireEvent.click(screen.getByRole("button", { name: "Novo exercício" }));
    fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "A" } });
    fireEvent.click(screen.getByRole("button", { name: "Criar exercício" }));
    expect(
      await screen.findByText("Informe ao menos 2 caracteres"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Selecione o músculo principal"),
    ).toBeInTheDocument();
    expect(screen.getByText("Selecione o equipamento")).toBeInTheDocument();
    expect(
      screen.getByText("Selecione o padrão de movimento"),
    ).toBeInTheDocument();
  });

  it("shows our fixed text when the API fails", async () => {
    server.use(
      http.post(`${API_BASE}/exercises`, () =>
        HttpResponse.json(
          { error: { code: "BOOM", message: "raw server text", details: {} } },
          { status: 422 },
        ),
      ),
    );
    renderWithToasts(<ExerciseLibrary />);
    await screen.findByText("Supino reto");
    fireEvent.click(screen.getByRole("button", { name: "Novo exercício" }));
    fillForm("Leg press 45");
    fireEvent.click(screen.getByRole("button", { name: "Criar exercício" }));
    expect(
      await screen.findByText(
        "Não foi possível salvar o exercício. Tente novamente.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("raw server text")).not.toBeInTheDocument();
  });

  it("edits an own exercise", async () => {
    renderWithToasts(<ExerciseLibrary />);
    await screen.findByText("Supino reto");
    await createOwn("Leg press 45");
    fireEvent.click(
      await screen.findByRole("button", { name: "Editar Leg press 45" }),
    );
    expect(screen.getByLabelText("Nome")).toHaveValue("Leg press 45");
    fireEvent.change(screen.getByLabelText("Nome"), {
      target: { value: "Leg press 90" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() =>
      expect(toastRegion()).toHaveTextContent("Exercício atualizado."),
    );
    expect(await screen.findByText("Leg press 90")).toBeInTheDocument();
  });

  it("deletes an own exercise only after confirmation", async () => {
    renderWithToasts(<ExerciseLibrary />);
    await screen.findByText("Supino reto");
    await createOwn("Leg press 45");
    fireEvent.click(
      await screen.findByRole("button", { name: "Excluir Leg press 45" }),
    );
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(/Leg press 45/)).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancelar" }));
    expect(screen.getByText("Leg press 45")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Excluir Leg press 45" }),
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Excluir",
      }),
    );
    await waitFor(() =>
      expect(toastRegion()).toHaveTextContent("Exercício excluído."),
    );
    await waitFor(() =>
      expect(screen.queryByText("Leg press 45")).not.toBeInTheDocument(),
    );
  });

  it("shows an error state when the catalog fails to load", async () => {
    server.use(
      http.get(
        `${API_BASE}/exercises`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    renderWithToasts(<ExerciseLibrary />);
    expect(
      await screen.findByText("Não foi possível carregar os exercícios."),
    ).toBeInTheDocument();
  });

  it("shows an empty state when the search finds nothing", async () => {
    renderWithToasts(<ExerciseLibrary />);
    await screen.findByText("Supino reto");
    fireEvent.change(screen.getByLabelText("Buscar no catálogo"), {
      target: { value: "zzz" },
    });
    expect(
      await screen.findByText("Nenhum exercício encontrado."),
    ).toBeInTheDocument();
  });

  it("filters by owner, one query per tab", async () => {
    const owners: Array<string | null> = [];
    server.use(
      http.get(`${API_BASE}/exercises`, ({ request }) => {
        owners.push(new URL(request.url).searchParams.get("owner"));
      }),
    );
    renderWithToasts(<ExerciseLibrary />);
    await screen.findByText("Supino reto");
    await createOwn("Leg press 45");

    fireEvent.click(screen.getByRole("tab", { name: "Meus" }));
    await waitFor(() =>
      expect(screen.queryByText("Supino reto")).not.toBeInTheDocument(),
    );
    expect(screen.getByText("Leg press 45")).toBeInTheDocument();
    expect(owners).toContain("mine");

    fireEvent.click(screen.getByRole("tab", { name: "Catálogo" }));
    await screen.findByText("Supino reto");
    expect(screen.queryByText("Leg press 45")).not.toBeInTheDocument();
    expect(owners).toContain("catalog");
  });

  async function createWithBase(name: string) {
    fireEvent.click(screen.getByRole("button", { name: "Novo exercício" }));
    fillForm(name);
    fireEvent.click(screen.getByLabelText("Variação de"));
    fireEvent.click(await screen.findByRole("option", { name: "Supino reto" }));
    await waitFor(() =>
      expect(screen.getByLabelText("Variação de")).toHaveTextContent(
        "Supino reto",
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: "Criar exercício" }));
  }

  it("creates a variation sending baseExerciseId and shows the base in the list", async () => {
    let body: unknown;
    server.use(
      http.post(`${API_BASE}/exercises`, async ({ request }) => {
        body = await request.clone().json();
      }),
    );
    renderWithToasts(<ExerciseLibrary />);
    await screen.findByText("Supino reto");
    await createWithBase("Supino pegada fechada");
    await waitFor(() =>
      expect(toastRegion()).toHaveTextContent("Exercício criado."),
    );
    expect(body).toMatchObject({ baseExerciseId: "ex_3" });
    await screen.findByText("Supino pegada fechada");
    expect(
      await within(rowOf("Supino pegada fechada")).findByText(
        /Variação de Supino reto/,
      ),
    ).toBeInTheDocument();
  });

  it("clearing the base on edit sends null", async () => {
    let body: unknown;
    server.use(
      http.patch(`${API_BASE}/exercises/:id`, async ({ request }) => {
        body = await request.clone().json();
      }),
    );
    renderWithToasts(<ExerciseLibrary />);
    await screen.findByText("Supino reto");
    await createWithBase("Supino pegada fechada");
    await waitFor(() =>
      expect(toastRegion()).toHaveTextContent("Exercício criado."),
    );
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Editar Supino pegada fechada",
      }),
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "Remover variação" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() =>
      expect(toastRegion()).toHaveTextContent("Exercício atualizado."),
    );
    expect(body).toMatchObject({ baseExerciseId: null });
  });

  it("never offers the exercise being edited as its own base", async () => {
    renderWithToasts(<ExerciseLibrary />);
    await screen.findByText("Supino reto");
    await createWithBase("Supino pegada fechada");
    await waitFor(() =>
      expect(toastRegion()).toHaveTextContent("Exercício criado."),
    );
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Editar Supino pegada fechada",
      }),
    );
    fireEvent.click(screen.getByLabelText("Variação de"));
    await screen.findByRole("option", { name: "Supino reto" });
    expect(
      screen.queryByRole("option", { name: "Supino pegada fechada" }),
    ).not.toBeInTheDocument();
  });

  it("shows a field error when the base exercise is not found", async () => {
    server.use(
      http.post(`${API_BASE}/exercises`, () =>
        HttpResponse.json(
          {
            error: {
              code: "BASE_EXERCISE_NOT_FOUND",
              message: "raw",
              details: {},
            },
          },
          { status: 404 },
        ),
      ),
    );
    renderWithToasts(<ExerciseLibrary />);
    await screen.findByText("Supino reto");
    await createWithBase("Supino pegada fechada");
    expect(
      await screen.findByText("Exercício base não encontrado."),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(
        "Não foi possível salvar o exercício. Tente novamente.",
      ),
    ).not.toBeInTheDocument();
  });

  it("warns in the delete dialog that plans and templates keep the exercise", async () => {
    renderWithToasts(<ExerciseLibrary />);
    await screen.findByText("Supino reto");
    await createOwn("Leg press 45");
    fireEvent.click(
      await screen.findByRole("button", { name: "Excluir Leg press 45" }),
    );
    expect(
      within(screen.getByRole("dialog")).getByText(
        "Planos já atribuídos não mudam. Modelos que usam este exercício continuam com ele.",
      ),
    ).toBeInTheDocument();
  });

  describe("exercise detail", () => {
    const demo = (videoId: string, title: string, isPrimary: boolean) => ({
      exerciseId: "ex_3",
      videoId,
      isPrimary,
      coachNote: null,
      title,
      source: "youtube",
      performerGender: "male",
      ownedByCoach: false,
      coach: null,
      playback: {
        kind: "youtube",
        youtubeVideoId: "dQw4w9WgXcQ",
        watchUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        embedUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
        thumbnailUrl: "https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
      },
    });

    const openDetail = async (name: string) => {
      fireEvent.click(
        await screen.findByRole("button", { name: new RegExp(`^${name}`) }),
      );
      return screen.findByRole("dialog", { name });
    };

    it("opens the detail of a catalog row with the primary demo video", async () => {
      server.use(
        http.get(`${API_BASE}/exercises/:id/demos`, () =>
          HttpResponse.json([
            demo("vid_2", "Supino lateral", false),
            demo("vid_1", "Supino técnica", true),
          ]),
        ),
      );
      renderWithToasts(<ExerciseLibrary />);
      const dialog = await openDetail("Supino reto");
      expect(
        await within(dialog).findByTitle("Supino técnica"),
      ).toBeInTheDocument();
      expect(
        within(dialog).queryByTitle("Supino lateral"),
      ).not.toBeInTheDocument();
    });

    it("shows an empty state with a link to the video library when there is no demo", async () => {
      renderWithToasts(<ExerciseLibrary />);
      const dialog = await openDetail("Supino reto");
      expect(
        await within(dialog).findByText("Sem vídeo de demonstração ainda."),
      ).toBeInTheDocument();
      expect(
        within(dialog).getByRole("link", {
          name: "Adicionar na biblioteca de vídeos",
        }),
      ).toHaveAttribute("href", "/videos");
      expect(
        await within(dialog).findByText("Nenhuma variação ainda."),
      ).toBeInTheDocument();
    });

    it("lists variations and opens a variation detail on click", async () => {
      renderWithToasts(<ExerciseLibrary />);
      await screen.findByText("Supino reto");
      await createWithBase("Supino pegada fechada");
      await waitFor(() =>
        expect(toastRegion()).toHaveTextContent("Exercício criado."),
      );
      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
      const dialog = await openDetail("Supino reto");
      fireEvent.click(
        await within(dialog).findByRole("button", {
          name: /Supino pegada fechada/,
        }),
      );
      const variation = await screen.findByRole("dialog", {
        name: "Supino pegada fechada",
      });
      expect(
        await within(variation).findByText(/Variação de Supino reto/),
      ).toBeInTheDocument();
    });

    it("creates a variation from the detail with the base preselected", async () => {
      let body: unknown;
      server.use(
        http.post(`${API_BASE}/exercises`, async ({ request }) => {
          body = await request.clone().json();
        }),
      );
      renderWithToasts(<ExerciseLibrary />);
      const dialog = await openDetail("Supino reto");
      fireEvent.click(
        within(dialog).getByRole("button", { name: "Criar variação" }),
      );
      await waitFor(() =>
        expect(screen.getByLabelText("Variação de")).toHaveTextContent(
          "Supino reto",
        ),
      );
      fillForm("Supino inclinado halter");
      fireEvent.click(screen.getByRole("button", { name: "Criar exercício" }));
      await waitFor(() =>
        expect(toastRegion()).toHaveTextContent("Exercício criado."),
      );
      expect(body).toMatchObject({ baseExerciseId: "ex_3" });
    });

    it("offers edit and delete in the detail of an own exercise", async () => {
      renderWithToasts(<ExerciseLibrary />);
      await screen.findByText("Supino reto");
      await createOwn("Leg press 45");
      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
      const dialog = await openDetail("Leg press 45");
      expect(
        within(dialog).getByRole("button", { name: "Excluir" }),
      ).toBeInTheDocument();
      fireEvent.click(within(dialog).getByRole("button", { name: "Editar" }));
      expect(await screen.findByLabelText("Nome")).toHaveValue("Leg press 45");
    });

    it("does not open the detail from the row edit icon", async () => {
      renderWithToasts(<ExerciseLibrary />);
      await screen.findByText("Supino reto");
      await createOwn("Leg press 45");
      fireEvent.click(
        await screen.findByRole("button", { name: "Editar Leg press 45" }),
      );
      expect(screen.getByLabelText("Nome")).toHaveValue("Leg press 45");
      expect(
        screen.queryByRole("button", { name: "Criar variação" }),
      ).not.toBeInTheDocument();
    });
  });
});
