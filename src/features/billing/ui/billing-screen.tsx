"use client";

import { useState } from "react";
import { useBillingOverview } from "../api/use-billing-overview";
import { CHARGE_STATUS_LABEL, TIER_LABEL, formatBRL, type Charge } from "@/entities/billing";
import { PixChargeModal } from "./pix-charge-modal";

const STATUS_CLS: Record<Charge["status"], string> = {
  paid: "bg-brand-50 text-brand-500 dark:bg-brand-500/15 dark:text-brand-400",
  pending: "bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-400",
  overdue: "bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-400",
  failed: "bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-400",
  expired: "bg-gray-100 text-gray-500 dark:bg-gray-500/15 dark:text-gray-400",
  cancelled: "bg-gray-100 text-gray-500 dark:bg-gray-500/15 dark:text-gray-400",
};

export function BillingScreen() {
  const { data, isLoading, isError, refetch } = useBillingOverview();
  const [chargeModalOpen, setChargeModalOpen] = useState(false);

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
  const pct = sub.maxSeats ? Math.round((sub.usedSeats / sub.maxSeats) * 100) : 0;
  const intervalLabel = (i: "month" | "session") => (i === "month" ? "/mês" : "/sessão");

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">Cobrança</h1>
        <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
          Seu plano na IronForge e a cobrança recorrente dos seus alunos.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-gray-200 bg-white p-6 lg:col-span-1 dark:border-gray-800 dark:bg-white/[0.03]">
          <p className="text-theme-sm text-gray-500 dark:text-gray-400">Seu plano</p>
          <p className="mt-1 text-title-sm font-bold text-gray-800 dark:text-white/90">{TIER_LABEL[sub.tier]}</p>
          <div className="mt-4">
            <div className="flex justify-between text-theme-xs text-gray-500 dark:text-gray-400">
              <span>{sub.usedSeats} de {sub.maxSeats ?? "∞"} alunos</span>
              <span>{sub.maxSeats ? `${pct}%` : "ilimitado"}</span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-gray-100 dark:bg-gray-800">
              <div className="h-2 rounded-full bg-brand-500" style={{ width: `${Math.min(pct, 100)}%` }} />
            </div>
          </div>
          <button type="button" className="mt-5 w-full rounded-lg bg-brand-500 px-4 py-2.5 text-theme-sm font-medium text-white hover:bg-brand-600">
            Fazer upgrade
          </button>
        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-6 lg:col-span-2 dark:border-gray-800 dark:bg-white/[0.03]">
          <div className="flex items-center justify-between">
            <h2 className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">Planos de serviço</h2>
            <button type="button" className="text-theme-sm font-medium text-brand-500 hover:underline">+ Novo plano</button>
          </div>
          {servicePlans.length === 0 ? (
            <p className="mt-4 text-theme-sm text-gray-400">Nenhum plano de serviço ainda. Crie um para começar a cobrar.</p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {servicePlans.map((p) => (
                <div key={p.id} className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                  <p className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">{p.name}</p>
                  <p className="mt-1 text-theme-sm text-brand-500">{formatBRL(p.priceCents)}{intervalLabel(p.interval)}</p>
                  <p className="mt-2 text-theme-xs text-gray-500">{p.activeStudents} aluno(s)</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
          <h2 className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
            Cobranças recentes
          </h2>
          <button
            type="button"
            onClick={() => setChargeModalOpen(true)}
            className="rounded-lg bg-brand-500 px-3 py-2 text-theme-sm font-medium text-white hover:bg-brand-600"
          >
            + Gerar cobrança PIX
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-800">
                {["Aluno", "Plano", "Valor", "Status"].map((c) => (
                  <th key={c} scope="col" className="px-5 py-3 text-theme-xs font-medium text-gray-500 dark:text-gray-400">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {charges.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-theme-sm text-gray-400">
                    Nenhuma cobrança ainda.
                  </td>
                </tr>
              ) : null}
              {charges.map((c) => (
                <tr key={c.id}>
                  <td className="px-5 py-4 text-theme-sm font-medium text-gray-800 dark:text-white/90">{c.studentName}</td>
                  <td className="px-5 py-4 text-theme-sm text-gray-600 dark:text-gray-300">{c.servicePlanName}</td>
                  <td className="px-5 py-4 text-theme-sm text-gray-600 dark:text-gray-300">{formatBRL(c.amountCents)}</td>
                  <td className="px-5 py-4">
                    <span className={`rounded-full px-2.5 py-0.5 text-theme-xs font-medium ${STATUS_CLS[c.status]}`}>
                      {CHARGE_STATUS_LABEL[c.status]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <PixChargeModal
        isOpen={chargeModalOpen}
        onClose={() => setChargeModalOpen(false)}
        servicePlans={servicePlans}
      />
    </div>
  );
}
