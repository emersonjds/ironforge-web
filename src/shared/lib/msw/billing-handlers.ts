import { http, HttpResponse } from "msw";
import { API_BASE } from "@/shared/lib/api/client";
import type { BillingOverview } from "@/entities/billing";

const unauthorized = (request: Request) => !request.headers.get("Authorization");

export function devBilling(): BillingOverview {
  return {
    subscription: { tier: "pro", usedSeats: 12, maxSeats: 20 },
    servicePlans: [
      { id: "sp_1", name: "Básico", priceCents: 12000, interval: "month", activeStudents: 7 },
      { id: "sp_2", name: "Premium", priceCents: 22000, interval: "month", activeStudents: 4 },
      { id: "sp_3", name: "Avulso", priceCents: 8000, interval: "session", activeStudents: 1 },
    ],
    charges: [
      { id: "ch_1", studentName: "Ana Personal", servicePlanName: "Premium", amountCents: 22000, status: "paid", dueDate: "2026-05-05" },
      { id: "ch_2", studentName: "Bruno Aluno", servicePlanName: "Básico", amountCents: 12000, status: "paid", dueDate: "2026-05-05" },
      { id: "ch_3", studentName: "Carla Inácio", servicePlanName: "Básico", amountCents: 12000, status: "pending", dueDate: "2026-05-10" },
    ],
  };
}

export const billingHandlers = [
  http.get(`${API_BASE}/coach/billing`, ({ request }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    return HttpResponse.json(devBilling());
  }),
];
