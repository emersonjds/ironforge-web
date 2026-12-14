import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { renderWithProviders } from "../test-utils";
import { server } from "../msw/server";
import { VideoLibrary, useUploadQueueStore } from "@/features/videos";
import { API_BASE } from "@/shared/lib/api/client";
import { devVideos, resetVideos } from "@/shared/lib/msw/video-handlers";
import { saveSession } from "@/shared/lib/auth/session";
import { TEST_SESSION } from "@/shared/lib/msw/auth-handlers";

function onlyCatalogVideos() {
  const items = devVideos().filter((v) => v.coachId === null);
  server.use(
    http.get(`${API_BASE}/videos`, ({ request }) =>
      new URL(request.url).searchParams.get("owner") === "mine"
        ? HttpResponse.json({ items: [], total: 0 })
        : HttpResponse.json({ items, total: items.length }),
    ),
  );
}

beforeEach(() => {
  resetVideos();
  useUploadQueueStore.getState().reset();
  window.localStorage.clear();
  saveSession(TEST_SESSION);
});

afterEach(() => {
  resetVideos();
  useUploadQueueStore.getState().reset();
  window.localStorage.clear();
});

describe("VideoLibrary — estados vazios", () => {
  it("sem filtro e sem vídeos próprios, convida a adicionar em vez de culpar os filtros", async () => {
    onlyCatalogVideos();
    renderWithProviders(<VideoLibrary />);

    expect(await screen.findByText("Você ainda não adicionou nenhum vídeo.")).toBeInTheDocument();
    expect(screen.queryByText(/corresponde aos filtros/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Limpar filtros" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /adicionar vídeo/i }).length).toBeGreaterThan(0);
  });

  it("com busca ativa e nenhum resultado, mantém a copy de filtros e o botão de limpar", async () => {
    renderWithProviders(<VideoLibrary />);
    await screen.findByText("Agachamento livre — técnica");

    fireEvent.change(screen.getByLabelText("Buscar por título"), { target: { value: "zzz-inexistente" } });

    expect(await screen.findByText("Nenhum vídeo corresponde aos filtros.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Limpar filtros" })).toBeInTheDocument();
  });
});

describe("CatalogGrid — acessibilidade", () => {
  it("dá ao botão de pré-visualizar um nome que inclui o título do vídeo", async () => {
    renderWithProviders(<VideoLibrary />);
    await screen.findByText("Agachamento livre — técnica");

    fireEvent.click(screen.getByRole("tab", { name: /catálogo ironforge/i }));

    expect(
      await screen.findByRole("button", { name: "Pré-visualizar Remada curvada com barra" }),
    ).toBeInTheDocument();
  });
});
