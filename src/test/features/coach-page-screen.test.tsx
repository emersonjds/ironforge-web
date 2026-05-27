import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "../msw/server";
import { renderWithProviders } from "../test-utils";
import { API_BASE } from "@/shared/lib/api/client";
import { CoachPageEditor } from "@/features/coach-page";

describe("CoachPageEditor (integração MSW)", () => {
  it("carrega o perfil do coach no formulário", async () => {
    renderWithProviders(<CoachPageEditor />);
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(await screen.findByDisplayValue("Emerson Coach")).toBeInTheDocument();
  });

  it("mostra erro com retry quando a API falha", async () => {
    server.use(http.get(`${API_BASE}/coach/profile`, () => new HttpResponse(null, { status: 500 })));
    renderWithProviders(<CoachPageEditor />);
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /tentar de novo/i })).toBeInTheDocument();
  });
});
