import type { BillingOverview, Charge, ChargeStatus, Subscription } from "../schema";

export interface BillingMetrics {
  /** Soma de cobranças pendentes + vencidas (o que ainda entra). */
  receivableCents: number;
  /** Soma de cobranças pagas. */
  receivedCents: number;
  /** Soma das cobranças vencidas (inadimplência). */
  overdueCents: number;
  /** Quantidade de cobranças vencidas. */
  overdueCount: number;
  /** Alunos ativos que ainda não estão em nenhum plano de serviço. */
  studentsWithoutPlan: number;
}

export function computeBillingMetrics({ subscription, servicePlans, charges }: BillingOverview): BillingMetrics {
  const sumWhere = (pred: (c: Charge) => boolean) =>
    charges.filter(pred).reduce((acc, c) => acc + c.amountCents, 0);

  const overdue = charges.filter((c) => c.status === "overdue");
  const studentsInPlans = servicePlans.reduce((acc, p) => acc + p.activeStudents, 0);

  return {
    receivableCents: sumWhere((c) => c.status === "pending" || c.status === "overdue"),
    receivedCents: sumWhere((c) => c.status === "paid"),
    overdueCents: overdue.reduce((acc, c) => acc + c.amountCents, 0),
    overdueCount: overdue.length,
    studentsWithoutPlan: Math.max(0, subscription.usedSeats - studentsInPlans),
  };
}

export type UpgradeCtaVariant = "link" | "outline" | "solid";

export interface SeatUsage {
  pct: number;
  remaining: number;
  isUnlimited: boolean;
  ctaVariant: UpgradeCtaVariant;
}

/** Uso de vagas + qual destaque o CTA de upgrade merece (proporcional à urgência). */
export function seatUsage(subscription: Subscription): SeatUsage {
  if (subscription.maxSeats === null) {
    return { pct: 0, remaining: Infinity, isUnlimited: true, ctaVariant: "link" };
  }
  const pct = Math.round((subscription.usedSeats / subscription.maxSeats) * 100);
  const ctaVariant: UpgradeCtaVariant = pct >= 100 ? "solid" : pct >= 80 ? "outline" : "link";
  return {
    pct,
    remaining: Math.max(0, subscription.maxSeats - subscription.usedSeats),
    isUnlimited: false,
    ctaVariant,
  };
}

// Vencido e falho primeiro (exigem ação), pago/cancelado por último (arquivo).
const STATUS_PRIORITY: Record<ChargeStatus, number> = {
  overdue: 0,
  failed: 1,
  pending: 2,
  expired: 3,
  paid: 4,
  cancelled: 5,
};

/** Ordena por urgência sem mutar a entrada. */
export function sortChargesByPriority(charges: Charge[]): Charge[] {
  return [...charges].sort((a, b) => STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status]);
}

export type ChargeStatusFilter = "all" | ChargeStatus;

export function filterChargesByStatus(charges: Charge[], filter: ChargeStatusFilter): Charge[] {
  return filter === "all" ? charges : charges.filter((c) => c.status === filter);
}

const ACTIONABLE: ReadonlySet<ChargeStatus> = new Set<ChargeStatus>(["overdue", "pending", "failed", "expired"]);

/** Cobrança ainda em aberto → o personal pode agir (cobrar/reenviar). */
export function isActionable(status: ChargeStatus): boolean {
  return ACTIONABLE.has(status);
}
