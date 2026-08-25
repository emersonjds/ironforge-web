"use client";

import type { MouseEvent } from "react";
import type { Athlete } from "@/entities/athlete";
import { Card } from "@/shared/ui/card";

const GOAL_LABEL: Record<Athlete["goal"], string> = {
  hypertrophy: "Hipertrofia",
  strength: "Força",
  cutting: "Cutting",
  recomp: "Recomp",
};
const LEVEL_LABEL: Record<Athlete["experienceLevel"], string> = {
  beginner: "Iniciante",
  intermediate: "Intermediário",
  advanced: "Avançado",
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

function formatWeight(kg: number | null): string {
  return kg == null ? "—" : `${kg} kg`;
}

function RemoveIcon() {
  return (
    <svg aria-hidden="true" className="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6 7h12M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m-8 0 1 12a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1l1-12"
      />
    </svg>
  );
}

// ── StudentsTable ────────────────────────────────────────────────────────────

const COLS = ["Aluno", "Objetivo", "Nível", "Peso", "Início", "Ações"];

export interface StudentsTableProps {
  items: Athlete[];
  isLoading?: boolean;
  onOpenDrawer: (athlete: Athlete, triggerEl: HTMLElement) => void;
  onRemove: (athlete: Athlete) => void;
}

export function StudentsTable({ items, isLoading, onOpenDrawer, onRemove }: StudentsTableProps) {
  function handleOpenDrawer(athlete: Athlete, e: MouseEvent<HTMLButtonElement>) {
    onOpenDrawer(athlete, e.currentTarget);
  }

  return (
    <Card className="overflow-x-auto rounded-xl">
      <table className="min-w-full text-left" aria-busy={isLoading ? true : undefined}>
        <thead>
          <tr className="border-b border-gray-200 dark:border-stroke-dark">
            {COLS.map((c) => (
              <th
                key={c}
                scope="col"
                className="px-5 py-3 text-theme-xs font-medium text-gray-500 dark:text-gray-400"
              >
                {c === "Ações" ? <span className="sr-only">Ações</span> : c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
          {isLoading
            ? Array.from({ length: 5 }).map((_, i) => (
                <tr key={`sk-${i}`}>
                  {COLS.map((c) => (
                    <td key={c} className="px-5 py-4">
                      <div className="h-4 w-24 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
                    </td>
                  ))}
                </tr>
              ))
            : items.map((a) => {
                const isSuspended = a.status === "suspended";
                const isPending = a.status === "pending";
                return (
                  <tr key={a.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.02]">
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={(e) => handleOpenDrawer(a, e)}
                          className="text-theme-sm font-medium text-brand-500 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 dark:text-brand-accent"
                        >
                          {a.displayName}
                        </button>
                        {isSuspended && (
                          <span
                            title="Acesso ao app bloqueado"
                            className="inline-flex items-center rounded-full bg-warning-50 px-2 py-0.5 text-theme-xs font-medium text-warning-700 dark:bg-warning-500/15 dark:text-warning-400"
                          >
                            Suspenso
                          </span>
                        )}
                        {isPending && (
                          <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-theme-xs font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                            Pendente
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-theme-sm text-gray-600 dark:text-gray-300">
                      {GOAL_LABEL[a.goal]}
                    </td>
                    <td className="px-5 py-4 text-theme-sm text-gray-600 dark:text-gray-300">
                      {LEVEL_LABEL[a.experienceLevel]}
                    </td>
                    <td className="px-5 py-4 text-theme-sm text-gray-600 dark:text-gray-300">
                      {formatWeight(a.bodyweightKg)}
                    </td>
                    <td className="px-5 py-4 text-theme-sm text-gray-600 dark:text-gray-300">
                      {formatDate(a.startedAt)}
                    </td>
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => onRemove(a)}
                        aria-label={`Remover ${a.displayName}`}
                        className="flex size-8 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-error-50 hover:text-error-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 dark:text-gray-500 dark:hover:bg-error-500/10 dark:hover:text-error-400"
                      >
                        <RemoveIcon />
                      </button>
                    </td>
                  </tr>
                );
              })}
        </tbody>
      </table>
    </Card>
  );
}
