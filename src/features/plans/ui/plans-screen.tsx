"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useState } from "react";
import Badge from "@/components/ui/badge/Badge";
import Button from "@/components/ui/button/Button";
import { GOAL_LABEL, LEVEL_LABEL } from "@/entities/plan";
import { PlusIcon } from "@/icons";
import { nextPageOffset } from "@/shared/lib/api/paging";
import { getPlanTemplates } from "@/shared/lib/api/plans";
import { Card } from "@/shared/ui/card";
import { LoadMore } from "@/shared/ui/load-more";
import { useDuplicatePlanTemplate } from "../api/use-duplicate-plan-template";
import { AssignModal } from "./assign-modal";
import { BulkAssignModal } from "./bulk-assign-modal";
import { DeletePlanModal, type DeletePlanTarget } from "./delete-plan-modal";
import { PlanCardMenu } from "./plan-card-menu";

const PAGE_SIZE = 50;

interface AssignTarget {
  templateId: string;
  templateName: string;
  weeks: number;
}

export function PlansScreen() {
  const templates = useInfiniteQuery({
    queryKey: ["coach", "plan-templates", "list"],
    queryFn: ({ pageParam }) =>
      getPlanTemplates({ limit: PAGE_SIZE, offset: pageParam }),
    initialPageParam: 0,
    getNextPageParam: nextPageOffset,
  });
  const { data, isLoading, isError, refetch } = templates;
  const items = data?.pages.flatMap((page) => page.items) ?? [];

  const [bulkTarget, setBulkTarget] = useState<AssignTarget | null>(null);
  const [assignTarget, setAssignTarget] = useState<AssignTarget | null>(null);
  const duplicate = useDuplicatePlanTemplate();
  const [deleteTarget, setDeleteTarget] = useState<DeletePlanTarget | null>(
    null,
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">
            Treinos
          </h1>
          <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
            Monte uma ficha uma vez e envie para um aluno ou para uma turma
            inteira.
          </p>
        </div>
        <Button
          href="/plans/builder"
          size="sm"
          startIcon={<PlusIcon className="size-4" />}
          className="shrink-0 whitespace-nowrap"
        >
          Nova ficha
        </Button>
      </header>

      {isError && !data ? (
        <Card variant="alert" role="alert" className="p-6 text-center">
          <p className="text-theme-sm text-error-600 dark:text-error-400">
            Não foi possível carregar suas fichas.
          </p>
          <Button size="sm" className="mt-3" onClick={() => refetch()}>
            Tentar de novo
          </Button>
        </Card>
      ) : isLoading ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))] gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-40 animate-pulse rounded-2xl border border-gray-200 bg-gray-50 dark:border-stroke-dark dark:bg-gray-800"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-theme-sm font-medium text-gray-800 dark:text-white/90">
            Nenhuma ficha ainda
          </p>
          <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
            Crie sua primeira ficha para enviar aos alunos.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))] gap-4">
          {items.map((t) => (
            <Card key={t.id} as="article" className="flex h-full flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
                  {t.name}
                </h2>
                <PlanCardMenu
                  templateName={t.name}
                  onDelete={() => setDeleteTarget({ id: t.id, name: t.name })}
                  onDuplicate={() => duplicate.mutate(t.id)}
                  isDuplicating={
                    duplicate.isPending && duplicate.variables === t.id
                  }
                />
              </div>
              {duplicate.isError && duplicate.variables === t.id && (
                <p
                  role="alert"
                  className="mt-2 text-theme-sm text-error-600 dark:text-error-400"
                >
                  Não foi possível duplicar a ficha. Tente de novo.
                </p>
              )}
              <dl className="mt-3 flex flex-wrap gap-2">
                <Badge size="sm" color="primary">
                  {GOAL_LABEL[t.targetGoal]}
                </Badge>
                <Badge size="sm" color="light">
                  {LEVEL_LABEL[t.targetLevel]}
                </Badge>
                <Badge size="sm" color="light">
                  {t.weeks} semanas
                </Badge>
                <Badge size="sm" color="light">
                  {t.days.length} {t.days.length === 1 ? "dia" : "dias"}
                </Badge>
              </dl>

              <div className="mt-auto space-y-2 pt-5">
                <Button
                  size="sm"
                  className="w-full"
                  onClick={() =>
                    setBulkTarget({
                      templateId: t.id,
                      templateName: t.name,
                      weeks: t.weeks,
                    })
                  }
                >
                  Enviar p/ turma
                </Button>
                <div className="flex gap-2">
                  <Button
                    href={`/plans/builder?id=${t.id}`}
                    variant="outline"
                    size="sm"
                    className="flex-1"
                  >
                    Editar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() =>
                      setAssignTarget({
                        templateId: t.id,
                        templateName: t.name,
                        weeks: t.weeks,
                      })
                    }
                  >
                    Atribuir a um aluno
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <LoadMore {...templates} />

      {bulkTarget && (
        <BulkAssignModal
          templateId={bulkTarget.templateId}
          templateName={bulkTarget.templateName}
          weeks={bulkTarget.weeks}
          onClose={() => setBulkTarget(null)}
        />
      )}

      {assignTarget && (
        <AssignModal
          templateId={assignTarget.templateId}
          templateName={assignTarget.templateName}
          weeks={assignTarget.weeks}
          onClose={() => setAssignTarget(null)}
        />
      )}

      <DeletePlanModal
        template={deleteTarget}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
