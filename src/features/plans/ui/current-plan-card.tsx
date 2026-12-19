"use client";

import { useState } from "react";
import { type Assignment, currentWeek } from "@/entities/plan";
import { Card } from "@/shared/ui/card";
import { useAssignments } from "../api/use-assignments";
import { CancelAssignmentModal } from "./cancel-assignment-modal";
import { EditPeriodizationModal } from "./edit-periodization-modal";
import { SwitchPlanModal } from "./switch-plan-modal";

const STATUS_LABEL: Record<Assignment["status"], string> = {
  active: "Ativo",
  paused: "Pausado",
  completed: "Concluído",
  archived: "Arquivado",
};

interface CurrentPlanCardProps {
  athleteId: string;
  athleteName: string;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("pt-BR");
}

function currentWeekLine(assignment: Assignment): string {
  const week = currentWeek(assignment.startDate, assignment.weeks);
  const config = assignment.weekConfigs.find(
    (weekConfig) => weekConfig.weekNumber === week,
  );
  const parts = [`Semana ${week} de ${assignment.weeks}`];
  if (config) {
    parts.push(`Volume ${Math.round((config.volumeMultiplier ?? 1) * 100)}%`);
    if (config.rir != null) parts.push(`RIR ${config.rir}`);
    if (config.intensityNote) parts.push(config.intensityNote);
  }
  return parts.join(" · ");
}

export function CurrentPlanCard({
  athleteId,
  athleteName,
}: CurrentPlanCardProps) {
  const { data, isLoading, isError, refetch } = useAssignments({ athleteId });
  const [isSwitchOpen, setIsSwitchOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<Assignment | null>(null);
  const [isPeriodizationOpen, setIsPeriodizationOpen] = useState(false);

  const items = data?.items ?? [];
  const sorted = [...items].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
  const current =
    sorted.find((a) => a.status === "active") ?? sorted[0] ?? null;
  const history = sorted.filter((a) => a.id !== current?.id);

  return (
    <Card
      as="section"
      aria-labelledby="current-plan-heading"
      className="space-y-4 p-5"
    >
      <div className="flex items-center justify-between">
        <h3
          id="current-plan-heading"
          className="text-theme-sm font-semibold text-gray-800 dark:text-white/90"
        >
          Plano atual
        </h3>
        {!isLoading && !isError && (
          <button
            type="button"
            onClick={() => setIsSwitchOpen(true)}
            className="text-theme-xs font-medium text-brand-500 hover:text-brand-600"
          >
            {current ? "Trocar plano" : "Atribuir plano"}
          </button>
        )}
      </div>

      {isLoading ? (
        <p
          role="status"
          aria-live="polite"
          className="text-theme-sm text-gray-400"
        >
          Carregando plano…
        </p>
      ) : isError ? (
        <div className="rounded-lg bg-error-50 px-3 py-2.5 dark:bg-error-500/10">
          <p
            role="alert"
            className="text-theme-xs text-error-600 dark:text-error-400"
          >
            Não foi possível carregar o plano deste aluno.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-1.5 text-theme-xs font-medium text-brand-500 hover:text-brand-600"
          >
            Tentar de novo
          </button>
        </div>
      ) : current ? (
        <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
                {current.name}
              </p>
              <p className="mt-0.5 text-theme-xs text-gray-500 dark:text-gray-400">
                Início em {formatDate(current.startDate)} · {current.weeks}{" "}
                semanas
              </p>
              <p className="mt-0.5 text-theme-xs text-gray-500 dark:text-gray-400">
                {currentWeekLine(current)}
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-theme-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
              {STATUS_LABEL[current.status]}
            </span>
          </div>
          {current.status !== "archived" && (
            <div className="mt-3 flex flex-wrap gap-x-4">
              <button
                type="button"
                onClick={() => setIsPeriodizationOpen(true)}
                className="min-h-11 text-theme-xs font-medium text-brand-500 hover:text-brand-600"
              >
                Editar periodização
              </button>
              <button
                type="button"
                onClick={() => setCancelTarget(current)}
                aria-label={`Cancelar plano ${current.name}`}
                title="Cancelar plano"
                className="min-h-11 text-theme-xs font-medium text-error-500 hover:text-error-600"
              >
                Cancelar plano
              </button>
            </div>
          )}
        </div>
      ) : (
        <p className="text-theme-sm text-gray-400 dark:text-gray-500">
          Nenhum plano atribuído a este aluno.
        </p>
      )}

      {!isLoading && !isError && history.length > 0 && (
        <details className="rounded-lg border border-gray-100 px-3 py-2 dark:border-gray-800">
          <summary className="cursor-pointer text-theme-xs font-medium text-gray-600 dark:text-gray-300">
            Histórico de planos ({history.length})
          </summary>
          <ul className="mt-2 space-y-2">
            {history.map((a) => (
              <li
                key={a.id}
                className="flex items-center justify-between gap-2 text-theme-xs text-gray-500 dark:text-gray-400"
              >
                <span>
                  {a.name} · {formatDate(a.startDate)}
                </span>
                <span>{STATUS_LABEL[a.status]}</span>
              </li>
            ))}
          </ul>
        </details>
      )}

      {isSwitchOpen && (
        <SwitchPlanModal
          athleteId={athleteId}
          athleteName={athleteName}
          currentAssignment={current}
          onClose={() => setIsSwitchOpen(false)}
        />
      )}

      {isPeriodizationOpen && current && (
        <EditPeriodizationModal
          assignment={current}
          onClose={() => setIsPeriodizationOpen(false)}
        />
      )}

      <CancelAssignmentModal
        assignment={cancelTarget}
        onClose={() => setCancelTarget(null)}
      />
    </Card>
  );
}
