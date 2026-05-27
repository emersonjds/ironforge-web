import { z } from "zod";

// Net-new: camada SaaS/billing, ainda não no data-model canônico (ver spec,
// pergunta aberta #1). Valores em centavos; formatação na UI via formatBRL.
export const SubscriptionTierSchema = z.enum(["free", "pro", "elite"]);
export const ChargeStatusSchema = z.enum(["paid", "pending", "overdue", "failed", "expired", "cancelled"]);
export const ServicePlanIntervalSchema = z.enum(["month", "session"]);

export const SubscriptionSchema = z.object({
  tier: SubscriptionTierSchema,
  usedSeats: z.number().int().min(0),
  maxSeats: z.number().int().positive().nullable(), // null = ilimitado
});
export type Subscription = z.infer<typeof SubscriptionSchema>;
export type ChargeStatus = z.infer<typeof ChargeStatusSchema>;

export const ServicePlanSchema = z.object({
  id: z.string(),
  name: z.string(),
  priceCents: z.number().int().min(0),
  interval: ServicePlanIntervalSchema,
  activeStudents: z.number().int().min(0),
});
export type ServicePlan = z.infer<typeof ServicePlanSchema>;

export const ChargeSchema = z.object({
  id: z.string(),
  studentName: z.string(),
  servicePlanName: z.string(),
  amountCents: z.number().int().min(0),
  status: ChargeStatusSchema,
  dueDate: z.string().date(),
  pixQrCodeBase64: z.string().nullable().default(null),
  pixCopiaECola: z.string().nullable().default(null),
  txid: z.string().nullable().default(null),
  providerChargeId: z.string().nullable().default(null),
  expiresAt: z.string().datetime().nullable().default(null),
  paidAt: z.string().datetime().nullable().default(null),
  studentId: z.string().nullable().default(null),
  servicePlanId: z.string().nullable().default(null),
});
export type Charge = z.infer<typeof ChargeSchema>;

export const BillingOverviewSchema = z.object({
  subscription: SubscriptionSchema,
  servicePlans: z.array(ServicePlanSchema),
  charges: z.array(ChargeSchema),
});
export type BillingOverview = z.infer<typeof BillingOverviewSchema>;

export const CHARGE_STATUS_LABEL: Record<z.infer<typeof ChargeStatusSchema>, string> = {
  paid: "Pago",
  pending: "Pendente",
  overdue: "Vencido",
  failed: "Falhou",
  expired: "Expirado",
  cancelled: "Cancelado",
};
export const TIER_LABEL: Record<z.infer<typeof SubscriptionTierSchema>, string> = {
  free: "Free",
  pro: "Pro",
  elite: "Elite",
};
