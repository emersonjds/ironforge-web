import { describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "../msw/server";
import { renderWithProviders } from "../test-utils";
import { API_BASE } from "@/shared/lib/api/client";
import { CoachProfileScreen } from "@/features/coach-profile";

describe("CoachProfileScreen (integração MSW)", () => {
  it("carrega os dados do personal no formulário", async () => {
    renderWithProviders(<CoachProfileScreen />);

    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(await screen.findByDisplayValue("Emerson Coach")).toBeInTheDocument();
    expect(screen.getByDisplayValue("emerson-coach")).toBeInTheDocument();
    expect(screen.getByDisplayValue("012345-G/SP")).toBeInTheDocument();
  });

  it("aponta a vitrine para o slug atual", async () => {
    renderWithProviders(<CoachProfileScreen />);

    const link = await screen.findByRole("link", { name: /abrir vitrine/i });

    expect(link).toHaveAttribute("href", "/p/emerson-coach");
  });

  it("só habilita salvar depois de uma alteração", async () => {
    renderWithProviders(<CoachProfileScreen />);

    const save = await screen.findByRole("button", { name: /salvar/i });
    expect(save).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/^nome$/i), {
      target: { value: "Emerson Silva" },
    });

    await waitFor(() => expect(save).toBeEnabled());
  });

  it("salva a alteração e confirma na tela", async () => {
    renderWithProviders(<CoachProfileScreen />);

    const bio = await screen.findByLabelText(/^bio$/i);
    fireEvent.change(bio, { target: { value: "Nova bio" } });
    fireEvent.click(screen.getByRole("button", { name: /salvar/i }));

    expect(await screen.findByRole("button", { name: /salvo/i })).toBeInTheDocument();
  });

  it("mostra erro com retry quando a API falha", async () => {
    server.use(
      http.get(`${API_BASE}/coach/profile`, () => new HttpResponse(null, { status: 500 })),
    );
    renderWithProviders(<CoachProfileScreen />);

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /tentar de novo/i })).toBeInTheDocument();
  });
});
