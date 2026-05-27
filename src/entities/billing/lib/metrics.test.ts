import { describe, expect, it } from "vitest";
import type { BillingOverview, Charge, ServicePlan } from "../schema";
import {
  computeBillingMetrics,
  seatUsage,
  sortChargesByPriority,
  filterChargesByStatus,
  isActionable,
} from "./metrics";

function charge(over: Partial<Charge> & Pick<Charge, "id" | "status" | "amountCents">): Charge {
  return {
    studentName: "Aluno",
    servicePlanName: "Básico",
    dueDate: "2026-05-10",
    pixQrCodeBase64: null,
    pixCopiaECola: null,
    txid: null,
    providerChargeId: null,
    expiresAt: null,
    paidAt: null,
    studentId: null,
    servicePlanId: null,
    ...over,
  };
}

const plan = (over: Partial<ServicePlan> & Pick<ServicePlan, "id" | "activeStudents">): ServicePlan => ({
  name: "Plano",
  priceCents: 10000,
  interval: "month",
  ...over,
});

describe("computeBillingMetrics", () => {
  const overview: BillingOverview = {
    subscription: { tier: "pro", usedSeats: 12, maxSeats: 20 },
    servicePlans: [plan({ id: "a", activeStudents: 7 }), plan({ id: "b", activeStudents: 3 })],
    charges: [
      charge({ id: "1", status: "paid", amountCents: 22000 }),
      charge({ id: "2", status: "pending", amountCents: 12000 }),
      charge({ id: "3", status: "overdue", amountCents: 8000 }),
      charge({ id: "4", status: "overdue", amountCents: 5000 }),
      charge({ id: "5", status: "cancelled", amountCents: 99900 }),
    ],
  };

  it("soma pending + overdue em 'a receber'", () => {
    expect(computeBillingMetrics(overview).receivableCents).toBe(12000 + 8000 + 5000);
  });

  it("soma apenas paid em 'recebido'", () => {
    expect(computeBillingMetrics(overview).receivedCents).toBe(22000);
  });

  it("expõe valor e contagem de vencidos", () => {
    const m = computeBillingMetrics(overview);
    expect(m.overdueCents).toBe(13000);
    expect(m.overdueCount).toBe(2);
  });

  it("calcula alunos sem plano como usedSeats menos a soma de activeStudents", () => {
    expect(computeBillingMetrics(overview).studentsWithoutPlan).toBe(12 - 10);
  });

  it("nunca retorna alunos sem plano negativo", () => {
    const o: BillingOverview = {
      ...overview,
      subscription: { tier: "pro", usedSeats: 5, maxSeats: 20 },
    };
    expect(computeBillingMetrics(o).studentsWithoutPlan).toBe(0);
  });
});

describe("seatUsage", () => {
  it("calcula percentual e vagas restantes", () => {
    const u = seatUsage({ tier: "pro", usedSeats: 12, maxSeats: 20 });
    expect(u.pct).toBe(60);
    expect(u.remaining).toBe(8);
    expect(u.isUnlimited).toBe(false);
  });

  it("trata plano ilimitado (maxSeats null)", () => {
    const u = seatUsage({ tier: "elite", usedSeats: 40, maxSeats: null });
    expect(u.isUnlimited).toBe(true);
    expect(u.pct).toBe(0);
    expect(u.ctaVariant).toBe("link");
  });

  it("CTA de upgrade é link abaixo de 80%", () => {
    expect(seatUsage({ tier: "pro", usedSeats: 12, maxSeats: 20 }).ctaVariant).toBe("link");
  });

  it("CTA de upgrade é outline entre 80% e 99%", () => {
    expect(seatUsage({ tier: "pro", usedSeats: 17, maxSeats: 20 }).ctaVariant).toBe("outline");
  });

  it("CTA de upgrade é solid em 100% ou acima", () => {
    expect(seatUsage({ tier: "pro", usedSeats: 20, maxSeats: 20 }).ctaVariant).toBe("solid");
  });
});

describe("sortChargesByPriority", () => {
  it("ordena vencido → falhou → pendente → expirado → pago → cancelado", () => {
    const input: Charge[] = [
      charge({ id: "paid", status: "paid", amountCents: 1 }),
      charge({ id: "cancelled", status: "cancelled", amountCents: 1 }),
      charge({ id: "pending", status: "pending", amountCents: 1 }),
      charge({ id: "overdue", status: "overdue", amountCents: 1 }),
      charge({ id: "failed", status: "failed", amountCents: 1 }),
      charge({ id: "expired", status: "expired", amountCents: 1 }),
    ];
    expect(sortChargesByPriority(input).map((c) => c.id)).toEqual([
      "overdue",
      "failed",
      "pending",
      "expired",
      "paid",
      "cancelled",
    ]);
  });

  it("não muta o array original", () => {
    const input: Charge[] = [
      charge({ id: "paid", status: "paid", amountCents: 1 }),
      charge({ id: "overdue", status: "overdue", amountCents: 1 }),
    ];
    sortChargesByPriority(input);
    expect(input.map((c) => c.id)).toEqual(["paid", "overdue"]);
  });
});

describe("filterChargesByStatus", () => {
  const list: Charge[] = [
    charge({ id: "1", status: "paid", amountCents: 1 }),
    charge({ id: "2", status: "overdue", amountCents: 1 }),
    charge({ id: "3", status: "pending", amountCents: 1 }),
  ];

  it("'all' devolve tudo", () => {
    expect(filterChargesByStatus(list, "all")).toHaveLength(3);
  });

  it("filtra por status exato", () => {
    expect(filterChargesByStatus(list, "overdue").map((c) => c.id)).toEqual(["2"]);
  });
});

describe("isActionable", () => {
  it("cobranças pendentes/vencidas/falhas/expiradas pedem ação", () => {
    expect(isActionable("overdue")).toBe(true);
    expect(isActionable("pending")).toBe(true);
    expect(isActionable("failed")).toBe(true);
    expect(isActionable("expired")).toBe(true);
  });

  it("cobranças pagas/canceladas não pedem ação", () => {
    expect(isActionable("paid")).toBe(false);
    expect(isActionable("cancelled")).toBe(false);
  });
});
