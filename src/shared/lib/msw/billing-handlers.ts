import { http, HttpResponse } from "msw";
import { API_BASE } from "@/shared/lib/api/client";
import { ChargeSchema, type BillingOverview, type Charge } from "@/entities/billing";

/** Mapa de ID → nome para o ambiente de desenvolvimento (espelha devAthletes()). */
const DEV_ATHLETE_NAMES: Record<string, string> = {
  ath_1: "Ana Personal",
  ath_2: "Bruno Aluno",
  ath_3: "Carla Inácio",
};

const unauthorized = (request: Request) => !request.headers.get("Authorization");

// Placeholders para cobranças existentes que não têm campos PIX
const PIX_DEFAULTS = {
  pixQrCodeBase64: null,
  pixCopiaECola: null,
  txid: null,
  providerChargeId: null,
  expiresAt: null,
  paidAt: null,
  studentId: null,
  servicePlanId: null,
} as const;

export function devBilling(): BillingOverview {
  return {
    subscription: { tier: "pro", usedSeats: 12, maxSeats: 20 },
    servicePlans: [
      { id: "sp_1", name: "Básico", priceCents: 12000, interval: "month", activeStudents: 7 },
      { id: "sp_2", name: "Premium", priceCents: 22000, interval: "month", activeStudents: 4 },
      { id: "sp_3", name: "Avulso", priceCents: 8000, interval: "session", activeStudents: 1 },
    ],
    charges: [
      { id: "ch_1", studentName: "Ana Personal", servicePlanName: "Premium", amountCents: 22000, status: "paid", dueDate: "2026-05-05", ...PIX_DEFAULTS },
      { id: "ch_2", studentName: "Bruno Aluno", servicePlanName: "Básico", amountCents: 12000, status: "overdue", dueDate: "2026-05-01", ...PIX_DEFAULTS, studentId: "ath_2", servicePlanId: "sp_1" },
      { id: "ch_3", studentName: "Carla Inácio", servicePlanName: "Básico", amountCents: 12000, status: "pending", dueDate: "2026-05-10", ...PIX_DEFAULTS, studentId: "ath_3", servicePlanId: "sp_1" },
    ],
  };
}

// Store in-memory mutable — seeded from devBilling(); reset via resetCharges().
let charges: Charge[] = devBilling().charges;

/** Reseta o store de cobranças para o estado inicial (teardown de teste). */
export function resetCharges(): void {
  charges = devBilling().charges;
}

export const billingHandlers = [
  http.get(`${API_BASE}/coach/billing`, ({ request }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const overview: BillingOverview = {
      ...devBilling(),
      charges,
    };
    return HttpResponse.json(overview);
  }),

  // POST /coach/charges — cria nova cobrança PIX
  http.post(`${API_BASE}/coach/charges`, async ({ request }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });

    const body: unknown = await request.json();
    // Validação mínima da entrada
    if (
      typeof body !== "object" ||
      body === null ||
      !("studentId" in body) ||
      !("servicePlanId" in body) ||
      !("amount" in body) ||
      !("description" in body)
    ) {
      return new HttpResponse(null, { status: 400 });
    }

    const input = body as { studentId: string; servicePlanId: string; amount: number; description: string };
    const now = Date.now();

    // Tenta encontrar o nome do aluno e do plano no store local — fallback para IDs
    const servicePlan = devBilling().servicePlans.find((p) => p.id === input.servicePlanId);

    const pixCopiaECola =
      `00020126330014BR.GOV.BCB.PIX01114${now}520400005303986540${(input.amount / 100).toFixed(2)}` +
      `5802BR5913IronForge Fit6009Sao Paulo62070503***6304${Math.random().toString(16).slice(2, 6).toUpperCase()}`;

    const newCharge = ChargeSchema.parse({
      id: `chg_${now}`,
      studentName: DEV_ATHLETE_NAMES[input.studentId] ?? input.studentId,
      servicePlanName: servicePlan?.name ?? input.servicePlanId,
      amountCents: input.amount,
      status: "pending",
      dueDate: new Date().toISOString().slice(0, 10),
      pixQrCodeBase64:
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
      pixCopiaECola,
      txid: `TXD${now}`,
      providerChargeId: `cha_${now}`,
      expiresAt: new Date(now + 30 * 60 * 1000).toISOString(),
      paidAt: null,
      studentId: input.studentId,
      servicePlanId: input.servicePlanId,
    });

    charges = [...charges, newCharge];

    return HttpResponse.json(newCharge, { status: 201 });
  }),

  // GET /coach/charges/:id — polling de uma cobrança
  http.get(`${API_BASE}/coach/charges/:id`, ({ request, params }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });

    const chargeId = String(params.id);
    const charge = charges.find((c) => c.id === chargeId);

    if (!charge) return new HttpResponse(null, { status: 404 });

    return HttpResponse.json(charge);
  }),

  // POST /coach/charges/:id/simulate-payment — helper de desenvolvimento
  http.post(`${API_BASE}/coach/charges/:id/simulate-payment`, ({ request, params }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });

    const chargeId = String(params.id);
    const idx = charges.findIndex((c) => c.id === chargeId);

    if (idx === -1) return new HttpResponse(null, { status: 404 });

    const updated: Charge = {
      ...charges[idx],
      status: "paid",
      paidAt: new Date().toISOString(),
    };

    charges = charges.map((c, i) => (i === idx ? updated : c));

    return HttpResponse.json(updated);
  }),
];
