"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { getPlanTemplates } from "@/shared/lib/api/plans";
import { GOAL_LABEL, LEVEL_LABEL } from "@/entities/plan";
import { BulkAssignModal } from "./bulk-assign-modal";

interface BulkTarget {
  templateId: string;
  templateName: string;
}

export function PlansScreen() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["coach", "plan-templates"],
    queryFn: getPlanTemplates,
  });
  const items = data?.items ?? [];

  const [bulkTarget, setBulkTarget] = useState<BulkTarget | null>(null);

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">Treinos</h1>
          <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
            Monte um template uma vez e envie para uma turma inteira.
          </p>
        </div>
        <Link href="/plans/builder" className="rounded-lg bg-brand-500 px-4 py-2.5 text-theme-sm font-medium text-white hover:bg-brand-600 dark:bg-brand-on-dark dark:text-brand-on-dark-text dark:hover:bg-brand-on-dark-hover">
          + Novo treino
        </Link>
      </header>

      {isError ? (
        <div role="alert" className="rounded-xl border border-error-200 bg-error-50 p-6 text-center dark:border-error-500/30 dark:bg-error-500/10">
          <p className="text-theme-sm text-error-600 dark:text-error-400">Não foi possível carregar seus treinos.</p>
          <button type="button" onClick={() => refetch()} className="mt-3 rounded-lg bg-brand-500 px-4 py-2 text-theme-sm font-medium text-white hover:bg-brand-600 dark:bg-brand-on-dark dark:text-brand-on-dark-text dark:hover:bg-brand-on-dark-hover">
            Tentar de novo
          </button>
        </div>
      ) : isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-40 animate-pulse rounded-2xl border border-gray-200 bg-gray-50 dark:border-stroke-dark dark:bg-gray-800" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center dark:border-stroke-dark dark:bg-gray-800">
          <p className="text-theme-sm font-medium text-gray-800 dark:text-white/90">Nenhum treino ainda</p>
          <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">Crie seu primeiro template para enviar aos alunos.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((t) => (
            <article key={t.id} className="flex flex-col rounded-2xl border border-gray-200 bg-white p-5 dark:border-stroke-dark dark:bg-gray-800">
              <h2 className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">{t.name}</h2>
              <dl className="mt-3 flex flex-wrap gap-2 text-theme-xs">
                <span className="rounded-full bg-brand-50 px-2.5 py-0.5 font-medium text-brand-500 dark:bg-brand-500/15 dark:text-brand-accent">{GOAL_LABEL[t.goal]}</span>
                <span className="rounded-full bg-gray-100 px-2.5 py-0.5 font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">{LEVEL_LABEL[t.level]}</span>
                <span className="rounded-full bg-gray-100 px-2.5 py-0.5 font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">{t.weeks} semanas</span>
                <span className="rounded-full bg-gray-100 px-2.5 py-0.5 font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">{t.dayCount} dias (ABCD)</span>
              </dl>
              <div className="mt-5 flex gap-2">
                <Link href={`/plans/builder?id=${t.id}`} className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-center text-theme-sm font-medium text-brand-500 hover:bg-gray-50 dark:border-stroke-dark dark:text-brand-accent dark:hover:bg-white/[0.04]">
                  Editar
                </Link>
                <button
                  type="button"
                  onClick={() => setBulkTarget({ templateId: t.id, templateName: t.name })}
                  className="flex-1 rounded-lg bg-brand-500 px-3 py-2 text-theme-sm font-medium text-white hover:bg-brand-600 dark:bg-brand-on-dark dark:text-brand-on-dark-text dark:hover:bg-brand-on-dark-hover"
                >
                  Enviar p/ turma
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Bulk-assign modal — rendered at root of this subtree, outside the card grid */}
      {bulkTarget && (
        <BulkAssignModal
          templateId={bulkTarget.templateId}
          templateName={bulkTarget.templateName}
          onClose={() => setBulkTarget(null)}
        />
      )}
    </div>
  );
}
