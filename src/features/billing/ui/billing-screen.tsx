"use client";

import { useMemo, useState } from "react";
import { useBillingOverview } from "../api/use-billing-overview";
import {
  CHARGE_STATUS_LABEL,
  TIER_LABEL,
  computeBillingMetrics,
  filterChargesByStatus,
  formatBRL,
  isActionable,
  seatUsage,
  sortChargesByPriority,
  type Charge,
  type ChargeStatusFilter,
} from "@/entities/billing";
import { PixChargeModal } from "./pix-charge-modal";
import { Card } from "@/shared/ui/card";

const STATUS_CLS: Record<Charge["status"], string> = {
  // dark:text-brand-accent (#74c69d, 7.76:1) replaces dark:text-brand-400 (#2d6a4f, 3.09:1 — fails AA)
  paid: "bg-brand-50 text-brand-500 dark:bg-brand-500/15 dark:text-brand-accent",
  pending: "bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-400",
  overdue: "bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-400",
  failed: "bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-400",
  expired: "bg-gray-100 text-gray-500 dark:bg-gray-500/15 dark:text-gray-400",
  cancelled: "bg-gray-100 text-gray-500 dark:bg-gray-500/15 dark:text-gray-400",
};

// Ícone por status — status NUNCA comunicado só por cor (WCAG 1.4.1).
function StatusIcon({ status }: { status: Charge["status"] }) {
  const common = { width: 12, height: 12, viewBox: "0 0 16 16", fill: "none", "aria-hidden": true } as const;
  const stroke = { stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (status) {
    case "paid":
      return <svg {...common}><path d="M3 8.5 6.5 12 13 4" {...stroke} /></svg>;
    case "overdue":
    case "failed":
      return <svg {...common}><path d="M8 1.5 15 14H1L8 1.5Z" {...stroke} /><path d="M8 6.5v3.2M8 11.6h.01" {...stroke} /></svg>;
    case "pending":
      return <svg {...common}><circle cx="8" cy="8" r="6.5" {...stroke} /><path d="M8 4.5V8l2.4 1.6" {...stroke} /></svg>;
    default: // expired, cancelled
      return <svg {...common}><circle cx="8" cy="8" r="6.5" {...stroke} /><path d="M5 8h6" {...stroke} /></svg>;
  }
}

function StatusBadge({ status }: { status: Charge["status"] }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-theme-xs font-medium ${STATUS_CLS[status]}`}>
      <StatusIcon status={status} />
      {CHARGE_STATUS_LABEL[status]}
    </span>
  );
}

function KpiTile({ label, value, hint, alert }: { label: string; value: string; hint?: string; alert?: boolean }) {
  return (
    <Card variant={alert ? "alert" : "default"} className="p-4">
      <p className="text-theme-xs text-gray-500 dark:text-gray-400">{label}</p>
      <p className={`mt-1 text-title-sm font-bold ${alert ? "text-error-600 dark:text-error-400" : "text-gray-800 dark:text-white/90"}`}>
        {value}
      </p>
      {hint ? <p className="mt-0.5 text-theme-xs text-gray-400">{hint}</p> : null}
    </Card>
  );
}

const FILTERS: { value: ChargeStatusFilter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "pending", label: "Pendente" },
  { value: "overdue", label: "Vencido" },
  { value: "paid", label: "Pago" },
];

function formatDueDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y.slice(2)}`;
}

export function BillingScreen() {
  const { data, isLoading, isError, refetch } = useBillingOverview();
  const [filter, setFilter] = useState<ChargeStatusFilter>("all");
  const [chargeContext, setChargeContext] = useState<Charge | null>(null);
  const [chargeModalOpen, setChargeModalOpen] = useState(false);

  const visibleCharges = useMemo(
    () => sortChargesByPriority(filterChargesByStatus(data?.charges ?? [], filter)),
    [data, filter],
  );

  function openNewCharge() {
    setChargeContext(null);
    setChargeModalOpen(true);
  }
  function openChargeFor(charge: Charge) {
    setChargeContext(charge);
    setChargeModalOpen(true);
  }

  if (isError) {
    return (
      <Card variant="alert" role="alert" className="p-6 text-center">
        <p className="text-theme-sm text-error-600 dark:text-error-400">Não foi possível carregar a cobrança.</p>
        <button type="button" onClick={() => refetch()} className="btn-primary mt-3 px-4 py-2 text-theme-sm">
          Tentar de novo
        </button>
      </Card>
    );
  }
  if (isLoading || !data) {
    return <p role="status" className="text-theme-sm text-gray-400">Carregando cobrança…</p>;
  }

  const { subscription: sub, servicePlans, charges } = data;
  const metrics = computeBillingMetrics(data);
  const usage = seatUsage(sub);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">Financeiro</h1>
        <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
          Quanto você tem a receber dos seus alunos e quem está em atraso.
        </p>
      </header>

      {/* ----- A operação: receita do personal (domina a tela) ----- */}
      <section className="space-y-4" aria-labelledby="alunos-billing">
        <h2 id="alunos-billing" className="sr-only">Cobrança dos alunos</h2>

        {/* KPIs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <KpiTile label="A receber" value={formatBRL(metrics.receivableCents)} hint="Pendentes + vencidas" />
          <KpiTile label="Recebido" value={formatBRL(metrics.receivedCents)} hint="Cobranças pagas" />
          <KpiTile
            label="Em atraso"
            value={formatBRL(metrics.overdueCents)}
            hint={`${metrics.overdueCount} cobrança${metrics.overdueCount === 1 ? "" : "s"}`}
            alert={metrics.overdueCount > 0}
          />
        </div>

        {/* Cobranças recentes */}
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-4 dark:border-stroke-dark">
            <h3 className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">Cobranças recentes</h3>
            <button
              type="button"
              onClick={openNewCharge}
              className="btn-primary px-3 py-2 text-theme-sm"
            >
              + Gerar cobrança PIX
            </button>
          </div>

          <div className="flex flex-wrap gap-2 px-5 pt-4" role="group" aria-label="Filtrar por status">
            {FILTERS.map((f) => {
              const active = filter === f.value;
              return (
                <button
                  key={f.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(f.value)}
                  className={`rounded-full px-3 py-1 text-theme-xs font-medium transition-colors ${
                    active
                      ? "bg-brand-500 text-white dark:bg-brand-on-dark dark:text-brand-on-dark-text dark:hover:bg-brand-on-dark-hover"
                      : "border border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-stroke-dark dark:text-gray-300 dark:hover:bg-gray-700"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          <div className="overflow-x-auto px-1 pb-1">
            <table className="min-w-full text-left" aria-label="Cobranças recentes">
              <thead>
                <tr className="border-b border-gray-200 dark:border-stroke-dark">
                  {["Aluno", "Plano", "Vencimento", "Valor", "Status", "Ação"].map((c) => (
                    <th key={c} scope="col" className="px-4 py-3 text-theme-xs font-medium text-gray-500 dark:text-gray-400">{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {visibleCharges.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-theme-sm text-gray-400">
                      {charges.length === 0 ? "Nenhuma cobrança ainda." : "Nenhuma cobrança neste filtro."}
                    </td>
                  </tr>
                ) : null}
                {visibleCharges.map((c) => {
                  const muted = !isActionable(c.status);
                  return (
                    <tr key={c.id}>
                      <td className={`px-4 py-4 text-theme-sm font-medium ${muted ? "text-gray-500 dark:text-gray-400" : "text-gray-800 dark:text-white/90"}`}>{c.studentName}</td>
                      <td className="px-4 py-4 text-theme-sm text-gray-600 dark:text-gray-300">{c.servicePlanName}</td>
                      <td className="px-4 py-4 text-theme-sm text-gray-600 tabular-nums dark:text-gray-300">{formatDueDate(c.dueDate)}</td>
                      <td className="px-4 py-4 text-theme-sm text-gray-600 tabular-nums dark:text-gray-300">{formatBRL(c.amountCents)}</td>
                      <td className="px-4 py-4"><StatusBadge status={c.status} /></td>
                      <td className="px-4 py-4">
                        {isActionable(c.status) ? (
                          <button
                            type="button"
                            onClick={() => openChargeFor(c)}
                            aria-label={`Cobrar via PIX — ${c.studentName}`}
                            className="rounded-lg border border-brand-500 px-3 py-1.5 text-theme-xs font-medium text-brand-500 hover:bg-brand-50 dark:border-brand-accent dark:text-brand-accent dark:hover:bg-brand-accent/10"
                          >
                            Cobrar via PIX
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Planos de serviço — configuração, seção secundária */}
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">Planos de serviço</h3>
            <button type="button" className="text-theme-sm font-medium text-brand-500 hover:underline dark:text-brand-accent">+ Novo plano</button>
          </div>
          {servicePlans.length === 0 ? (
            <p className="mt-4 text-theme-sm text-gray-400">Nenhum plano de serviço ainda. Crie um para começar a cobrar.</p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {servicePlans.map((p) => (
                <div key={p.id} className="rounded-xl border border-gray-200 p-4 dark:border-stroke-dark">
                  <p className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">{p.name}</p>
                  <p className="mt-1 text-theme-sm text-brand-500 dark:text-brand-accent">{formatBRL(p.priceCents)}{p.interval === "month" ? "/mês" : "/sessão"}</p>
                  <p className="mt-2 text-theme-xs text-gray-500">{p.activeStudents} aluno(s)</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </section>

      {/* ----- Housekeeping: a conta do personal na IronForge (compacto) ----- */}
      <Card as="section" className="p-5" aria-labelledby="conta-ironforge">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-[12rem] flex-1">
            <h2 id="conta-ironforge" className="text-theme-xs text-gray-500 dark:text-gray-400">Minha conta na IronForge</h2>
            <p className="mt-0.5 text-theme-sm font-semibold text-gray-800 dark:text-white/90">
              Plano {TIER_LABEL[sub.tier]}
            </p>
            <div className="mt-2 max-w-xs">
              <div className="flex justify-between text-theme-xs text-gray-500 dark:text-gray-400">
                <span>{sub.usedSeats} de {sub.maxSeats ?? "∞"} alunos</span>
                <span>{usage.isUnlimited ? "ilimitado" : `${usage.pct}%`}</span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-gray-100 dark:bg-gray-700">
                <div
                  className={`h-1.5 rounded-full ${usage.ctaVariant === "solid" ? "bg-error-500" : usage.ctaVariant === "outline" ? "bg-warning-500" : "bg-brand-500 dark:bg-brand-on-dark"}`}
                  style={{ width: `${Math.min(usage.pct, 100)}%` }}
                />
              </div>
            </div>
          </div>
          <UpgradeCta variant={usage.ctaVariant} remaining={usage.isUnlimited ? null : usage.remaining} />
        </div>
      </Card>

      <PixChargeModal
        isOpen={chargeModalOpen}
        onClose={() => setChargeModalOpen(false)}
        servicePlans={servicePlans}
        initialCharge={chargeContext}
      />
    </div>
  );
}

// CTA de upgrade proporcional à urgência: discreto com folga, destacado perto/no limite.
function UpgradeCta({ variant, remaining }: { variant: "link" | "outline" | "solid"; remaining: number | null }) {
  if (variant === "link") {
    return (
      <button type="button" className="text-theme-sm font-medium text-brand-500 hover:underline dark:text-brand-accent">
        Conhecer planos
      </button>
    );
  }
  if (variant === "outline") {
    return (
      <button type="button" className="rounded-lg border border-warning-500 px-4 py-2 text-theme-sm font-medium text-warning-700 hover:bg-warning-50 dark:text-warning-400 dark:hover:bg-warning-500/10">
        {remaining === 0 ? "No limite — fazer upgrade" : `${remaining} vaga${remaining === 1 ? "" : "s"} restante${remaining === 1 ? "" : "s"} — fazer upgrade`}
      </button>
    );
  }
  return (
    <button type="button" className="btn-primary px-4 py-2 text-theme-sm">
      Limite atingido — fazer upgrade
    </button>
  );
}
