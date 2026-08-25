import { describe, expect, it } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "../msw/server";
import { renderWithProviders } from "../test-utils";
import { API_BASE } from "@/shared/lib/api/client";
import { BillingScreen } from "@/features/billing";
import type { BillingOverview, Charge } from "@/entities/billing";

const PIX_NULLS = {
  pixQrCodeBase64: null,
  pixCopiaECola: null,
  txid: null,
  providerChargeId: null,
  expiresAt: null,
  paidAt: null,
  studentId: null,
  servicePlanId: null,
} as const;

function charge(over: Partial<Charge> & Pick<Charge, "id" | "status" | "amountCents" | "studentName">): Charge {
  return { servicePlanName: "Básico", dueDate: "2026-05-10", ...PIX_NULLS, ...over };
}

const FIXTURE: BillingOverview = {
  subscription: { tier: "pro", usedSeats: 12, maxSeats: 20 },
  servicePlans: [
    { id: "sp_1", name: "Básico", priceCents: 12000, interval: "month", activeStudents: 7 },
    { id: "sp_2", name: "Premium", priceCents: 22000, interval: "month", activeStudents: 5 },
  ],
  charges: [
    charge({ id: "c_paid", studentName: "Ana Personal", servicePlanName: "Premium", amountCents: 22000, status: "paid" }),
    charge({ id: "c_over", studentName: "Carla Inácio", amountCents: 8000, status: "overdue", studentId: "ath_3", servicePlanId: "sp_1" }),
  ],
};

const useFixture = () =>
  server.use(http.get(`${API_BASE}/coach/billing`, () => HttpResponse.json(FIXTURE)));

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

  it("exibe a barra de KPIs financeiros (a receber, recebido, em atraso)", async () => {
    useFixture();
    renderWithProviders(<BillingScreen />);
    await screen.findByText("Carla Inácio");
    expect(screen.getByText("A receber")).toBeInTheDocument();
    expect(screen.getByText("Recebido")).toBeInTheDocument();
    expect(screen.getByText("Em atraso")).toBeInTheDocument();
  });

  it("a tabela de cobranças tem nome acessível", async () => {
    useFixture();
    renderWithProviders(<BillingScreen />);
    await screen.findByText("Carla Inácio");
    expect(screen.getByRole("table", { name: /cobranças recentes/i })).toBeInTheDocument();
  });

  it("filtra a tabela por status", async () => {
    useFixture();
    renderWithProviders(<BillingScreen />);
    await screen.findByText("Carla Inácio");
    expect(screen.getByText("Ana Personal")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^vencido/i }));
    expect(screen.getByText("Carla Inácio")).toBeInTheDocument();
    expect(screen.queryByText("Ana Personal")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^pago/i }));
    expect(screen.getByText("Ana Personal")).toBeInTheDocument();
    expect(screen.queryByText("Carla Inácio")).not.toBeInTheDocument();
  });

  it("mostra ação inline 'Cobrar via PIX' só em linhas em aberto e abre o modal", async () => {
    useFixture();
    renderWithProviders(<BillingScreen />);
    await screen.findByText("Carla Inácio");

    // Só a cobrança vencida (Carla) é acionável; a paga (Ana) não.
    const actions = screen.getAllByRole("button", { name: /cobrar via pix/i });
    expect(actions).toHaveLength(1);

    fireEvent.click(actions[0]);
    expect(await screen.findByRole("heading", { name: /gerar cobrança pix/i })).toBeInTheDocument();
  });
});
