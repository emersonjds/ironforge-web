"use client";

import { useState, useRef } from "react";
import { useCoachAthletes } from "@/entities/athlete";
import type { AthleteListItem } from "@/entities/athlete";
import { useStudentsFilter } from "../model/use-students-filter";
import { StudentsFilters } from "./students-filters";
import { StudentsTable } from "./students-table";
import { InviteAthleteModal } from "./invite-athlete-modal";
import { StudentDrawer } from "./student-drawer";
import { TerminateAthleteModal } from "./terminate-athlete-modal";
import { Card } from "@/shared/ui/card";

export function StudentsScreen() {
  const { data, isLoading, isError, refetch } = useCoachAthletes();
  const rawItems = data?.items ?? [];

  // Alunos com acompanhamento encerrado são removidos da listagem principal.
  // O histórico deles permanece no backend (soft-delete).
  const items = rawItems.filter((a) => a.relationStatus !== "terminated");

  const { search, setSearch, quickFilter, setQuickFilter, filtered, clear } =
    useStudentsFilter(items);

  const [isInviteOpen, setIsInviteOpen] = useState(false);

  // Drawer state
  const [drawerAthlete, setDrawerAthlete] = useState<AthleteListItem | null>(null);
  const drawerTriggerRef = useRef<HTMLElement | null>(null);

  // Terminate modal state
  const [terminateTarget, setTerminateTarget] = useState<AthleteListItem | null>(null);

  function handleOpenDrawer(athlete: AthleteListItem, triggerEl: HTMLElement) {
    drawerTriggerRef.current = triggerEl;
    setDrawerAthlete(athlete);
  }

  function handleCloseDrawer() {
    setDrawerAthlete(null);
  }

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

      <StudentDrawer
        athlete={drawerAthlete}
        triggerRef={drawerTriggerRef}
        onClose={handleCloseDrawer}
      />

      <TerminateAthleteModal
        athlete={terminateTarget}
        onClose={() => setTerminateTarget(null)}
      />

      {isError ? (
        <Card
          variant="alert"
          role="alert"
          className="p-6 text-center"
        >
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
              <StudentsTable
                items={[]}
                isLoading
                onOpenDrawer={() => {}}
                onTerminate={() => {}}
              />
            </>
          ) : items.length === 0 ? (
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
              onOpenDrawer={handleOpenDrawer}
              onTerminate={(a) => setTerminateTarget(a)}
            />
          )}
        </>
      )}
    </div>
  );
}
