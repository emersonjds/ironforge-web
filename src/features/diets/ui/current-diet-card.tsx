"use client";

import { useState } from "react";
import { ApiError } from "@/shared/lib/api/client";
import { Card } from "@/shared/ui/card";
import { useAthleteDiet } from "../api/use-athlete-diet";
import { SwitchDietModal } from "./switch-diet-modal";

interface CurrentDietCardProps {
  athleteId: string;
  athleteName: string;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("pt-BR");
}

export function CurrentDietCard({
  athleteId,
  athleteName,
}: CurrentDietCardProps) {
  const {
    data: current,
    isLoading,
    isError,
    error,
    refetch,
  } = useAthleteDiet(athleteId);
  const [isSwitchOpen, setIsSwitchOpen] = useState(false);

  const notFound = error instanceof ApiError && error.status === 404;

  return (
    <Card
      as="section"
      aria-labelledby="current-diet-heading"
      className="space-y-4 p-5"
    >
      <div className="flex items-center justify-between">
        <h3
          id="current-diet-heading"
          className="text-theme-sm font-semibold text-gray-800 dark:text-white/90"
        >
          Dieta atual
        </h3>
        {!isLoading && (!isError || notFound) && (
          <button
            type="button"
            onClick={() => setIsSwitchOpen(true)}
            className="text-theme-xs font-medium text-brand-500 hover:text-brand-600"
          >
            {current ? "Trocar dieta" : "Atribuir dieta"}
          </button>
        )}
      </div>

      {isLoading ? (
        <p
          role="status"
          aria-live="polite"
          className="text-theme-sm text-gray-400"
        >
          Carregando dieta…
        </p>
      ) : isError && !notFound ? (
        <div className="rounded-lg bg-error-50 px-3 py-2.5 dark:bg-error-500/10">
          <p
            role="alert"
            className="text-theme-xs text-error-600 dark:text-error-400"
          >
            Não foi possível carregar a dieta deste aluno.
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
          <p className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
            {current.name}
          </p>
          <p className="mt-0.5 text-theme-xs text-gray-500 dark:text-gray-400">
            Atribuída em {formatDate(current.createdAt)}
          </p>
          <div className="mt-3 max-h-64 overflow-y-auto whitespace-pre-line rounded-lg bg-gray-50 p-3 text-theme-sm text-gray-700 dark:bg-white/[0.03] dark:text-gray-300">
            {current.content.trim() === "" ? (
              <span className="text-gray-400 dark:text-gray-500">
                Sem conteúdo.
              </span>
            ) : (
              current.content
            )}
          </div>
        </div>
      ) : (
        <p className="text-theme-sm text-gray-400 dark:text-gray-500">
          Nenhuma dieta atribuída a este aluno.
        </p>
      )}

      {isSwitchOpen && (
        <SwitchDietModal
          athleteId={athleteId}
          athleteName={athleteName}
          hasCurrentDiet={current != null}
          onClose={() => setIsSwitchOpen(false)}
        />
      )}
    </Card>
  );
}
