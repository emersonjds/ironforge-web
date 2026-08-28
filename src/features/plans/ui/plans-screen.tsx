"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { deletePlanTemplate, getPlanTemplates } from "@/shared/lib/api/plans";
import { GOAL_LABEL, LEVEL_LABEL } from "@/entities/plan";
import { BulkAssignModal } from "./bulk-assign-modal";
import { AssignModal } from "./assign-modal";
import { PlanCardMenu } from "./plan-card-menu";

interface AssignTarget {
  templateId: string;
  templateName: string;
}

export function PlansScreen() {
  const qc = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["coach", "plan-templates"],
    queryFn: () => getPlanTemplates(),
  });
  const items = data?.items ?? [];

  const [bulkTarget, setBulkTarget] = useState<AssignTarget | null>(null);
  const [assignTarget, setAssignTarget] = useState<AssignTarget | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const deleteMutation = useMutation({
    mutationFn: deletePlanTemplate,
    onSuccess: () => {
      setDeleteError(null);
      void qc.invalidateQueries({ queryKey: ["coach", "plan-templates"] });
    },
    onError: (err: Error) => setDeleteError(err.message),
  });

  function handleDelete(id: string, name: string) {
    if (!window.confirm(`Excluir a ficha "${name}"? Essa ação não pode ser desfeita.`)) return;
    deleteMutation.mutate(id);
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">Treinos</h1>
          <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
            Monte uma ficha uma vez e envie para um aluno ou para uma turma inteira.
          </p>
        </div>
        <Link
          href="/plans/builder"
          className="inline-flex min-h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-lg bg-brand-500 px-4 text-theme-sm font-medium text-white hover:bg-brand-600 dark:bg-brand-on-dark dark:text-brand-on-dark-text dark:hover:bg-brand-on-dark-hover"
        >
          + Nova ficha
        </Link>
      </header>

      {deleteError && (
        <p role="alert" className="rounded-lg bg-error-50 px-4 py-2 text-theme-sm text-error-600 dark:bg-error-500/10 dark:text-error-400">
          {deleteError}
        </p>
      )}

      {isError ? (
        <div role="alert" className="rounded-xl border border-error-200 bg-error-50 p-6 text-center dark:border-error-500/30 dark:bg-error-500/10">
          <p className="text-theme-sm text-error-600 dark:text-error-400">Não foi possível carregar suas fichas.</p>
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
          <p className="text-theme-sm font-medium text-gray-800 dark:text-white/90">Nenhuma ficha ainda</p>
          <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">Crie sua primeira ficha para enviar aos alunos.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((t) => (
            <article key={t.id} className="flex h-full flex-col rounded-2xl border border-gray-200 bg-white p-5 dark:border-stroke-dark dark:bg-gray-800">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">{t.name}</h2>
                <PlanCardMenu
                  templateName={t.name}
                  onDelete={() => handleDelete(t.id, t.name)}
                  disabled={deleteMutation.isPending}
                />
              </div>
              <dl className="mt-3 flex flex-wrap gap-2 text-theme-xs">
                <span className="rounded-full bg-brand-50 px-2.5 py-0.5 font-medium text-brand-500 dark:bg-brand-500/15 dark:text-brand-accent">{GOAL_LABEL[t.targetGoal]}</span>
                <span className="rounded-full bg-gray-100 px-2.5 py-0.5 font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">{LEVEL_LABEL[t.targetLevel]}</span>
                <span className="rounded-full bg-gray-100 px-2.5 py-0.5 font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">{t.weeks} semanas</span>
                <span className="rounded-full bg-gray-100 px-2.5 py-0.5 font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                  {t.days.length} {t.days.length === 1 ? "dia" : "dias"}
                </span>
              </dl>

              <div className="mt-auto space-y-2 pt-5">
                <button
                  type="button"
                  onClick={() => setBulkTarget({ templateId: t.id, templateName: t.name })}
                  className="w-full rounded-lg bg-brand-500 px-3 py-2 text-theme-sm font-medium text-white hover:bg-brand-600 dark:bg-brand-on-dark dark:text-brand-on-dark-text dark:hover:bg-brand-on-dark-hover"
                >
                  Enviar p/ turma
                </button>
                <div className="flex gap-2">
                  <Link href={`/plans/builder?id=${t.id}`} className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-center text-theme-sm font-medium text-brand-500 hover:bg-gray-50 dark:border-stroke-dark dark:text-brand-accent dark:hover:bg-white/[0.04]">
                    Editar
                  </Link>
                  <button
                    type="button"
                    onClick={() => setAssignTarget({ templateId: t.id, templateName: t.name })}
                    className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-theme-sm font-medium text-brand-500 hover:bg-gray-50 dark:border-stroke-dark dark:text-brand-accent dark:hover:bg-white/[0.04]"
                  >
                    Atribuir a um aluno
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {bulkTarget && (
        <BulkAssignModal
          templateId={bulkTarget.templateId}
          templateName={bulkTarget.templateName}
          onClose={() => setBulkTarget(null)}
        />
      )}

      {assignTarget && (
        <AssignModal
          templateId={assignTarget.templateId}
          templateName={assignTarget.templateName}
          onClose={() => setAssignTarget(null)}
        />
      )}
    </div>
  );
}
