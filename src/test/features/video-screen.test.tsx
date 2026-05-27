import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "../msw/server";
import { renderWithProviders } from "../test-utils";
import { API_BASE } from "@/shared/lib/api/client";
import { VideoLibrary } from "@/features/videos";

const PATH = `${API_BASE}/coach/videos`;

describe("VideoLibrary (integração MSW)", () => {
  it("mostra loading e depois os vídeos", async () => {
    renderWithProviders(<VideoLibrary />);
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(await screen.findByText("Agachamento livre — técnica")).toBeInTheDocument();
  });

  it("mostra estado vazio quando não há vídeos", async () => {
    server.use(http.get(PATH, () => HttpResponse.json({ items: [] })));
    renderWithProviders(<VideoLibrary />);
    expect(await screen.findByText(/nenhum vídeo ainda/i)).toBeInTheDocument();
  });

  it("mostra erro com retry quando a API falha", async () => {
    server.use(http.get(PATH, () => new HttpResponse(null, { status: 500 })));
    renderWithProviders(<VideoLibrary />);
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /tentar de novo/i })).toBeInTheDocument();
  });
});
