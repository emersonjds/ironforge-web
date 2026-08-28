"use client";

import type { QuickFilter } from "@/entities/athlete";

const CHIPS: { label: string; value: QuickFilter }[] = [
  { label: "Todos", value: { kind: "all" } },
  { label: "Pendentes", value: { kind: "status", status: "pending" } },
  { label: "Suspensos", value: { kind: "status", status: "suspended" } },
];

const GOALS = [
  { label: "Hipertrofia", goal: "hypertrophy" },
  { label: "Força", goal: "strength" },
  { label: "Cutting", goal: "cutting" },
  { label: "Recomp", goal: "recomp" },
] as const;

function chipActive(chip: QuickFilter, current: QuickFilter): boolean {
  if (chip.kind !== current.kind) return false;
  if (chip.kind === "status" && current.kind === "status") return chip.status === current.status;
  return true;
}

export function StudentsFilters({
  search,
  onSearch,
  quickFilter,
  onQuickFilter,
}: {
  search: string;
  onSearch: (value: string) => void;
  quickFilter: QuickFilter;
  onQuickFilter: (value: QuickFilter) => void;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="w-full sm:max-w-xs">
        <label htmlFor="student-search" className="sr-only">
          Buscar aluno por nome
        </label>
        <input
          id="student-search"
          type="search"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="Buscar por nome"
          className="w-full rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-base text-gray-800 shadow-theme-xs sm:text-theme-sm focus:border-brand-500 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-stroke-dark dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-placeholder-dark"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtros rápidos">
        {CHIPS.map((chip) => {
          const active = chipActive(chip.value, quickFilter);
          return (
            <button
              key={chip.label}
              type="button"
              aria-pressed={active}
              onClick={() => onQuickFilter(chip.value)}
              className={
                active
                  ? "inline-flex min-h-11 items-center rounded-full bg-brand-500 px-4 text-theme-sm font-medium text-white dark:bg-brand-on-dark dark:text-brand-on-dark-text"
                  : "inline-flex min-h-11 items-center rounded-full border border-gray-200 bg-white px-4 text-theme-sm font-medium text-gray-600 hover:bg-gray-50 dark:border-stroke-dark dark:bg-gray-900 dark:text-gray-300"
              }
            >
              {chip.label}
            </button>
          );
        })}

        <label htmlFor="goal-filter" className="sr-only">
          Filtrar por objetivo
        </label>
        <select
          id="goal-filter"
          value={quickFilter.kind === "goal" ? quickFilter.goal : ""}
          onChange={(e) =>
            onQuickFilter(
              e.target.value
                ? { kind: "goal", goal: e.target.value as (typeof GOALS)[number]["goal"] }
                : { kind: "all" },
            )
          }
          className="min-h-11 rounded-full border border-gray-200 bg-white px-3 text-base font-medium text-gray-600 focus:border-brand-500 sm:text-theme-sm focus:outline-hidden dark:border-stroke-dark dark:bg-gray-900 dark:text-gray-300"
        >
          <option value="">Objetivo</option>
          {GOALS.map((g) => (
            <option key={g.goal} value={g.goal}>
              {g.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
