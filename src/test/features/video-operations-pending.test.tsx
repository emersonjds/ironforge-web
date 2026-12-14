import { fireEvent, screen, within } from "@testing-library/react";
import { delay, http } from "msw";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { VideoLibrary } from "@/features/videos";
import { API_BASE } from "@/shared/lib/api/client";
import { resetVideos } from "@/shared/lib/msw/video-handlers";
import { server } from "../msw/server";
import { renderWithProviders } from "../test-utils";

const VIDEO_TITLE = "Agachamento livre — técnica";

const neverResolves = async () => {
  await delay("infinite");
};

async function openRowAction(action: string) {
  renderWithProviders(<VideoLibrary />);
  await screen.findByText(VIDEO_TITLE);
  const row = screen.getByText(VIDEO_TITLE).closest("tr") as HTMLElement;
  fireEvent.click(
    within(row).getByRole("button", { name: `Ações para ${VIDEO_TITLE}` }),
  );
  fireEvent.click(screen.getByRole("menuitem", { name: action }));
}

async function selectExerciseOption(name: string) {
  const combobox = await screen.findByRole("combobox", { name: "Exercício" });
  fireEvent.focus(combobox);
  fireEvent.mouseDown(await screen.findByRole("option", { name }));
}

beforeEach(resetVideos);
afterEach(resetVideos);

describe("vídeos — estado pendente", () => {
  it("editar vídeo trava o botão com 'Salvando…'", async () => {
    server.use(http.patch(`${API_BASE}/videos/:id`, neverResolves));
    await openRowAction("Editar");

    fireEvent.change(await screen.findByLabelText("Título"), {
      target: { value: "Agachamento — novo" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    expect(
      await screen.findByRole("button", { name: "Salvando…" }),
    ).toBeDisabled();
  });

  it("excluir vídeo trava o botão com 'Excluindo…'", async () => {
    server.use(http.delete(`${API_BASE}/videos/:id`, neverResolves));
    await openRowAction("Excluir");

    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));

    expect(
      await screen.findByRole("button", { name: "Excluindo…" }),
    ).toBeDisabled();
  });

  it("vincular vídeo trava o botão com 'Vinculando…'", async () => {
    server.use(http.post(`${API_BASE}/exercises/:id/demos`, neverResolves));
    await openRowAction("Vincular a exercício");

    await selectExerciseOption("Remada curvada");
    fireEvent.click(screen.getByRole("button", { name: "Vincular" }));

    expect(
      await screen.findByRole("button", { name: "Vinculando…" }),
    ).toBeDisabled();
  });

  it("vincular em massa trava o botão com 'Vinculando…'", async () => {
    server.use(http.post(`${API_BASE}/exercises/:id/demos`, neverResolves));
    renderWithProviders(<VideoLibrary />);
    await screen.findByText(VIDEO_TITLE);

    fireEvent.click(screen.getByLabelText(`Selecionar ${VIDEO_TITLE}`));
    fireEvent.click(screen.getByLabelText("Selecionar Supino reto — pegada"));
    fireEvent.click(
      screen.getByRole("button", { name: "Vincular a exercício" }),
    );
    await selectExerciseOption("Remada curvada");
    fireEvent.click(screen.getByRole("button", { name: /vincular 2/i }));

    expect(
      await screen.findByRole("button", { name: "Vinculando…" }),
    ).toBeDisabled();
  });
});
