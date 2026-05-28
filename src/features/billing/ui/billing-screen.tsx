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

const STATUS_CLS: Record<Charge["status"], string> = {
  paid: "bg-brand-50 text-brand-500 dark:bg-brand-500/15 dark:text-brand-400",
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
    <div
      className={`rounded-xl border p-4 ${
        alert
          ? "border-error-200 bg-error-50 dark:border-error-500/30 dark:bg-error-500/10"
          : "border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]"
      }`}
    >
      <p className="text-theme-xs text-gray-500 dark:text-gray-400">{label}</p>
      <p className={`mt-1 text-title-sm font-bold ${alert ? "text-error-600 dark:text-error-400" : "text-gray-800 dark:text-white/90"}`}>
        {value}
      </p>
      {hint ? <p className="mt-0.5 text-theme-xs text-gray-400">{hint}</p> : null}
    </div>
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
      <div role="alert" className="rounded-xl border border-error-200 bg-error-50 p-6 text-center dark:border-error-500/30 dark:bg-error-500/10">
        <p className="text-theme-sm text-error-600 dark:text-error-400">Não foi possível carregar a cobrança.</p>
        <button type="button" onClick={() => refetch()} className="mt-3 rounded-lg bg-brand-500 px-4 py-2 text-theme-sm font-medium text-white hover:bg-brand-600">
          Tentar de novo
        </button>
      </div>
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
        <h1 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">Cobrança</h1>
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
        <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-4 dark:border-gray-800">
            <h3 className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">Cobranças recentes</h3>
            <button
              type="button"
              onClick={openNewCharge}
              className="rounded-lg bg-brand-500 px-3 py-2 text-theme-sm font-medium text-white hover:bg-brand-600"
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
                      ? "bg-brand-500 text-white"
                      : "border border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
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
                <tr className="border-b border-gray-200 dark:border-gray-800">
                  {["Aluno", "Plano", "Vencimento", "Valor", "Status", "Ação"].map((c) => (
                    <th key={c} scope="col" className="px-4 py-3 text-theme-xs font-medium text-gray-500 dark:text-gray-400">{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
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
                            className="rounded-lg border border-brand-500 px-3 py-1.5 text-theme-xs font-medium text-brand-500 hover:bg-brand-50 dark:border-brand-400 dark:text-brand-400 dark:hover:bg-brand-500/10"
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
        </div>

        {/* Planos de serviço — configuração, seção secundária */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
          <div className="flex items-center justify-between">
            <h3 className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">Planos de serviço</h3>
            <button type="button" className="text-theme-sm font-medium text-brand-500 hover:underline">+ Novo plano</button>
          </div>
          {servicePlans.length === 0 ? (
            <p className="mt-4 text-theme-sm text-gray-400">Nenhum plano de serviço ainda. Crie um para começar a cobrar.</p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {servicePlans.map((p) => (
                <div key={p.id} className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                  <p className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">{p.name}</p>
                  <p className="mt-1 text-theme-sm text-brand-500">{formatBRL(p.priceCents)}{p.interval === "month" ? "/mês" : "/sessão"}</p>
                  <p className="mt-2 text-theme-xs text-gray-500">{p.activeStudents} aluno(s)</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ----- Housekeeping: a conta do personal na IronForge (compacto) ----- */}
      <section className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]" aria-labelledby="conta-ironforge">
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
              <div className="mt-1 h-1.5 rounded-full bg-gray-100 dark:bg-gray-800">
                <div
                  className={`h-1.5 rounded-full ${usage.ctaVariant === "solid" ? "bg-error-500" : usage.ctaVariant === "outline" ? "bg-warning-500" : "bg-brand-500"}`}
                  style={{ width: `${Math.min(usage.pct, 100)}%` }}
                />
              </div>
            </div>
          </div>
          <UpgradeCta variant={usage.ctaVariant} remaining={usage.isUnlimited ? null : usage.remaining} />
        </div>
      </section>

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
      <button type="button" className="text-theme-sm font-medium text-brand-500 hover:underline dark:text-brand-400">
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
    <button type="button" className="rounded-lg bg-brand-500 px-4 py-2 text-theme-sm font-medium text-white hover:bg-brand-600">
      Limite atingido — fazer upgrade
    </button>
  );
}
