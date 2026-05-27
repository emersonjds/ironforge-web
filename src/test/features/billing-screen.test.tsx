import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "../msw/server";
import { renderWithProviders } from "../test-utils";
import { API_BASE } from "@/shared/lib/api/client";
import { BillingScreen } from "@/features/billing";

describe("BillingScreen (integração MSW)", () => {
  it("mostra loading e depois planos e cobranças", async () => {
    renderWithProviders(<BillingScreen />);
    expect(screen.getByRole("status")).toBeInTheDocument();
    // "Premium" aparece no card do plano de serviço E na coluna "Plano" da tabela → findAllByText
    const premiums = await screen.findAllByText("Premium");
    expect(premiums.length).toBeGreaterThan(0);
    expect(screen.getByText("Ana Personal")).toBeInTheDocument();
  });

  it("mostra erro com retry quando a API falha", async () => {
    server.use(http.get(`${API_BASE}/coach/billing`, () => new HttpResponse(null, { status: 500 })));
    renderWithProviders(<BillingScreen />);
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /tentar de novo/i })).toBeInTheDocument();
  });
});
