"use client";

import { useDeferredValue, useState } from "react";
import InputField from "@/components/form/input/InputField";
import Badge from "@/components/ui/badge/Badge";
import Button from "@/components/ui/button/Button";
import {
  EQUIPMENT_LABELS,
  type Exercise,
  MUSCLE_LABELS,
} from "@/entities/exercise";
import { PencilIcon, PlusIcon, TrashBinIcon } from "@/icons";
import { Card } from "@/shared/ui/card";
import { TabList } from "@/shared/ui/tabs";
import { useExerciseLibrary } from "../api/use-exercise-mutations";
import { DeleteExerciseDialog } from "./delete-exercise-dialog";
import { BaseExerciseName, ExerciseDetailModal } from "./exercise-detail-modal";
import { ExerciseFormModal } from "./exercise-form-modal";

type FormTarget = { exercise?: Exercise; baseExerciseId?: string } | null;
type OwnerTab = "all" | "mine" | "catalog";

const OWNER_TABS = [
  { id: "all", label: "Todos" },
  { id: "mine", label: "Meus" },
  { id: "catalog", label: "Catálogo" },
] as const;

const iconButton =
  "inline-flex size-11 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-brand-500 dark:text-gray-400 dark:hover:bg-white/[0.04]";

export function ExerciseLibrary() {
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search.trim());
  const [formTarget, setFormTarget] = useState<FormTarget>(null);
  const [deleteTarget, setDeleteTarget] = useState<Exercise | null>(null);
  const [detail, setDetail] = useState<Exercise | null>(null);
  const [ownerTab, setOwnerTab] = useState<OwnerTab>("all");
  const {
    data,
    isLoading,
    isError,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useExerciseLibrary(
    deferredSearch,
    ownerTab === "all" ? undefined : ownerTab,
  );
  const items = data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">
            Exercícios
          </h1>
          <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
            Catálogo IronForge e as suas variações. Clique em um exercício para
            ver o vídeo e criar a sua variação; no treino, todos aparecem no
            seletor.
          </p>
        </div>
        <Button
          startIcon={<PlusIcon className="size-4" />}
          onClick={() => setFormTarget({})}
        >
          Novo exercício
        </Button>
      </header>

      <TabList
        idPrefix="exercise-library"
        label="Origem dos exercícios"
        activeId={ownerTab}
        onChange={(id) => setOwnerTab(id as OwnerTab)}
        tabs={OWNER_TABS}
      />

      <div>
        <label className="sr-only" htmlFor="exercise-search">
          Buscar no catálogo
        </label>
        <InputField
          id="exercise-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar exercício…"
          className="w-full sm:w-72"
        />
      </div>

      {formTarget && (
        <ExerciseFormModal
          exercise={formTarget.exercise}
          baseExerciseId={formTarget.baseExerciseId}
          onClose={() => setFormTarget(null)}
        />
      )}
      <ExerciseDetailModal
        exercise={detail}
        onClose={() => setDetail(null)}
        onSelect={setDetail}
        onCreateVariation={(base) => {
          setDetail(null);
          setFormTarget({ baseExerciseId: base.id });
        }}
        onEdit={(exercise) => {
          setDetail(null);
          setFormTarget({ exercise });
        }}
        onDelete={(exercise) => {
          setDetail(null);
          setDeleteTarget(exercise);
        }}
      />
      <DeleteExerciseDialog
        exercise={deleteTarget}
        onClose={() => setDeleteTarget(null)}
      />

      {isLoading ? (
        <p
          role="status"
          className="text-theme-sm text-gray-500 dark:text-gray-400"
        >
          Carregando exercícios…
        </p>
      ) : isError ? (
        <Card variant="alert" role="alert" className="p-6 text-center">
          <p className="text-theme-sm text-error-600 dark:text-error-400">
            Não foi possível carregar os exercícios.
          </p>
          <Button size="sm" className="mt-3" onClick={() => refetch()}>
            Tentar de novo
          </Button>
        </Card>
      ) : items.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-theme-sm text-gray-500 dark:text-gray-400">
            Nenhum exercício encontrado.
          </p>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-gray-200 dark:divide-stroke-dark">
            {items.map((exercise) => {
              const isOwn = !!exercise.ownerCoachId;
              return (
                <li
                  key={exercise.id}
                  className="flex items-center gap-1 px-2 py-1"
                >
                  <button
                    type="button"
                    onClick={() => setDetail(exercise)}
                    className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-brand-500 dark:hover:bg-white/[0.04]"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-theme-sm font-medium text-gray-800 dark:text-white/90">
                        {exercise.name}
                      </span>
                      {exercise.primaryMuscle && exercise.equipment && (
                        <span className="block truncate text-theme-xs text-gray-500 dark:text-gray-400">
                          {MUSCLE_LABELS[exercise.primaryMuscle]} ·{" "}
                          {EQUIPMENT_LABELS[exercise.equipment]}
                          {exercise.baseExerciseId && (
                            <BaseExerciseName id={exercise.baseExerciseId} />
                          )}
                        </span>
                      )}
                    </span>
                    <Badge size="sm" color={isOwn ? "primary" : "light"}>
                      {isOwn ? "Meu" : "Catálogo"}
                    </Badge>
                  </button>
                  {isOwn && (
                    <div className="flex shrink-0">
                      <button
                        type="button"
                        aria-label={`Editar ${exercise.name}`}
                        onClick={() => setFormTarget({ exercise })}
                        className={iconButton}
                      >
                        <PencilIcon className="size-5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Excluir ${exercise.name}`}
                        onClick={() => setDeleteTarget(exercise)}
                        className={iconButton}
                      >
                        <TrashBinIcon className="size-5" />
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {hasNextPage && !isError && (
        <Button
          variant="outline"
          className="w-full"
          disabled={isFetchingNextPage}
          onClick={() => fetchNextPage()}
        >
          {isFetchingNextPage ? "Carregando…" : "Carregar mais"}
        </Button>
      )}
    </div>
  );
}
