import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { server } from "../msw/server";
import { renderWithProviders } from "../test-utils";
import { API_BASE } from "@/shared/lib/api/client";
import { resetCharges } from "@/shared/lib/msw/billing-handlers";
import { usePollCharge } from "@/features/billing/api/use-poll-charge";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const AUTH = { Authorization: "Bearer dev-coach" };
const JSON_HEADERS = { ...AUTH, "Content-Type": "application/json" };

async function postCharge(body: Record<string, unknown>, headers?: Record<string, string>) {
  return fetch(`${API_BASE}/coach/charges`, {
    method: "POST",
    headers: headers ?? JSON_HEADERS,
    body: JSON.stringify(body),
  });
}

async function getCharge(id: string) {
  return fetch(`${API_BASE}/coach/charges/${id}`, { headers: AUTH });
}

async function simulatePaymentFetch(id: string) {
  return fetch(`${API_BASE}/coach/charges/${id}/simulate-payment`, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify({}),
  });
}

const VALID_BODY = {
  studentId: "stu_test",
  servicePlanId: "sp_1",
  amount: 12000,
  description: "Básico",
};

// Componente mínimo para o teste de polling
function PollTest({ chargeId }: { chargeId: string }) {
  const { data } = usePollCharge(chargeId);
  return <div data-testid="status">{data?.status ?? "loading"}</div>;
}

// ---------------------------------------------------------------------------
// Setup: resetar store in-memory entre testes para evitar contaminação
// ---------------------------------------------------------------------------

beforeEach(() => {
  resetCharges();
});

afterEach(() => {
  server.resetHandlers();
});

// ---------------------------------------------------------------------------
// POST /coach/charges
// ---------------------------------------------------------------------------

describe("POST /coach/charges (MSW handler)", () => {
  it("cria cobrança e retorna dados PIX", async () => {
    const res = await postCharge(VALID_BODY);

    expect(res.status).toBe(201);

    const body = await res.json();
    expect(body.status).toBe("pending");
    expect(body.amountCents).toBe(12000);
    expect(typeof body.pixCopiaECola).toBe("string");
    expect(body.pixCopiaECola.length).toBeGreaterThan(0);
    expect(body.pixQrCodeBase64).toMatch(/^data:image\/png;base64,/);
  });

  it("retorna 401 sem Authorization", async () => {
    const res = await postCharge(VALID_BODY, { "Content-Type": "application/json" });

    expect(res.status).toBe(401);
  });

  it("retorna 400 com body inválido", async () => {
    const res = await postCharge({ studentId: "stu_test" });

    expect(res.status).toBe(400);
  });
});

// ---------------------------------------------------------------------------
// GET /coach/charges/:id
// ---------------------------------------------------------------------------

describe("GET /coach/charges/:id (MSW handler)", () => {
  it("retorna cobrança existente por ID", async () => {
    const createRes = await postCharge(VALID_BODY);
    expect(createRes.status).toBe(201);
    const created = await createRes.json();
    const id: string = created.id;

    const res = await getCharge(id);

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.id).toBe(id);
    expect(body.status).toBe("pending");
  });

  it("retorna 404 para ID inexistente", async () => {
    const res = await getCharge("nonexistent-id-xyz");

    expect(res.status).toBe(404);
  });
});

// ---------------------------------------------------------------------------
// POST /coach/charges/:id/simulate-payment
// ---------------------------------------------------------------------------

describe("POST /coach/charges/:id/simulate-payment (MSW handler)", () => {
  it("simula pagamento e retorna status paid", async () => {
    const createRes = await postCharge(VALID_BODY);
    expect(createRes.status).toBe(201);
    const { id } = await createRes.json();

    const res = await simulatePaymentFetch(id);

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("paid");
    expect(typeof body.paidAt).toBe("string");
    expect(body.paidAt).not.toBeNull();
  });

  it("polling de cobrança detecta status paid após simulate", async () => {
    // "ch_3" já existe no devBilling com status "pending"
    renderWithProviders(<PollTest chargeId="ch_3" />);

    // Polling busca a cobrança — deve aparecer "pending"
    await screen.findByText("pending");

    // Simula pagamento direto pela fetch
    const simRes = await simulatePaymentFetch("ch_3");
    expect(simRes.status).toBe(200);

    // Aguarda o hook de polling detectar a mudança para "paid"
    await waitFor(
      () => {
        expect(screen.getByTestId("status")).toHaveTextContent("paid");
      },
      { timeout: 10000 },
    );
  });
});
