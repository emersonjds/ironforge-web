"use client";

import { useState } from "react";
import type { Athlete } from "@/entities/athlete";
import { OPEN_STATUSES, useAthletes } from "@/entities/athlete";
import { Card } from "@/shared/ui/card";
import { LoadMore } from "@/shared/ui/load-more";
import { useStudentsFilter } from "../model/use-students-filter";
import { InviteAthleteModal } from "./invite-athlete-modal";
import { RemoveAthleteModal } from "./remove-athlete-modal";
import { StudentsFilters } from "./students-filters";
import { StudentsTable } from "./students-table";

export function StudentsScreen() {
  const { search, setSearch, quickFilter, setQuickFilter, clear, isFiltering } =
    useStudentsFilter();
  const athletes = useAthletes({
    search,
    status: quickFilter.kind === "status" ? quickFilter.status : OPEN_STATUSES,
    goal: quickFilter.kind === "goal" ? quickFilter.goal : undefined,
  });
  const { items: filtered, isLoading, isError, data, refetch } = athletes;

  const [isInviteOpen, setIsInviteOpen] = useState(false);

  const [removeTarget, setRemoveTarget] = useState<Athlete | null>(null);

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">
          Alunos
        </h1>
        <button
          type="button"
          onClick={() => setIsInviteOpen(true)}
          className="btn-primary px-4 py-2.5 text-theme-sm"
        >
          + Convidar aluno
        </button>
      </header>

      <InviteAthleteModal
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
      />

      <RemoveAthleteModal
        athlete={removeTarget}
        onClose={() => setRemoveTarget(null)}
      />

      {isError && !data ? (
        <Card variant="alert" role="alert" className="p-6 text-center">
          <p className="text-theme-sm text-error-600 dark:text-error-400">
            Não foi possível carregar seus alunos.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="btn-primary mt-3 px-4 py-2 text-theme-sm"
          >
            Tentar de novo
          </button>
        </Card>
      ) : (
        <>
          <StudentsFilters
            search={search}
            onSearch={setSearch}
            quickFilter={quickFilter}
            onQuickFilter={setQuickFilter}
          />

          {isLoading ? (
            <>
              <p role="status" aria-live="polite" className="sr-only">
                Carregando alunos…
              </p>
              <StudentsTable items={[]} isLoading onRemove={() => {}} />
            </>
          ) : filtered.length === 0 && !isFiltering ? (
            <Card className="p-10 text-center">
              <p className="text-theme-sm font-medium text-gray-800 dark:text-white/90">
                Nenhum aluno ainda
              </p>
              <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
                Convide seu primeiro aluno para começar a montar treinos.
              </p>
            </Card>
          ) : filtered.length === 0 ? (
            <Card role="status" aria-live="polite" className="p-10 text-center">
              <p className="text-theme-sm text-gray-600 dark:text-gray-300">
                Nenhum aluno corresponde aos filtros.
              </p>
              <button
                type="button"
                onClick={clear}
                className="btn-outline mt-3 px-4 py-2 text-theme-sm"
              >
                Limpar filtros
              </button>
            </Card>
          ) : (
            <StudentsTable
              items={filtered}
              onRemove={(a) => setRemoveTarget(a)}
            />
          )}

          <LoadMore {...athletes} />
        </>
      )}
    </div>
  );
}
