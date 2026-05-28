import { BillingOverviewSchema, ChargeSchema, type BillingOverview, type Charge } from "@/entities/billing";
import { apiGet, apiPost } from "./client";

// TODO(auth): token virá da sessão do coach quando o backend existir.
const TOKEN = "dev-coach";

/** GET /coach/billing — assinatura SaaS + planos de serviço + cobranças. */
export function getBillingOverview(): Promise<BillingOverview> {
  return apiGet("/coach/billing", BillingOverviewSchema, { token: TOKEN });
}

export interface CreateChargeInput {
  studentId: string;
  servicePlanId: string;
  amount: number; // centavos
  description: string;
}

export type CreateChargeResponse = Charge;

/** POST /coach/charges — gera nova cobrança PIX. */
export function createCharge(input: CreateChargeInput): Promise<CreateChargeResponse> {
  return apiPost("/coach/charges", input, ChargeSchema, { token: TOKEN });
}

/** GET /coach/charges/:id — busca cobrança por ID (usado para polling). */
export function getCharge(chargeId: string): Promise<Charge> {
  return apiGet(`/coach/charges/${chargeId}`, ChargeSchema, { token: TOKEN });
}

/** POST /coach/charges/:id/simulate-payment — helper de desenvolvimento. */
export function simulatePayment(chargeId: string): Promise<Charge> {
  return apiPost(`/coach/charges/${chargeId}/simulate-payment`, {}, ChargeSchema, { token: TOKEN });
}
