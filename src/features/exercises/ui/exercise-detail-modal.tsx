"use client";

import Link from "next/link";
import { useId } from "react";
import Button from "@/components/ui/button/Button";
import { Modal } from "@/components/ui/modal";
import {
  EQUIPMENT_LABELS,
  type Exercise,
  MUSCLE_LABELS,
} from "@/entities/exercise";
import { VideoPlayer } from "@/entities/video";
import {
  useExercise,
  useExerciseDemos,
  useExerciseVariations,
} from "../api/use-exercise-mutations";

export function BaseExerciseName({ id }: { id: string }) {
  const { data } = useExercise(id);
  return data ? <> · Variação de {data.name}</> : null;
}

const statusText = "text-theme-sm text-gray-500 dark:text-gray-400";

function RetryAlert({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div role="alert" className="flex flex-col items-start gap-2">
      <p className="text-theme-sm text-error-600 dark:text-error-400">
        {message}
      </p>
      <Button size="sm" variant="outline" onClick={onRetry}>
        Tentar de novo
      </Button>
    </div>
  );
}

function DemoVideo({ exerciseId }: { exerciseId: string }) {
  const { data, isLoading, isError, refetch } = useExerciseDemos(exerciseId);

  if (isLoading)
    return (
      <div
        role="status"
        className="flex aspect-video items-center justify-center rounded-lg bg-gray-100 dark:bg-gray-800"
      >
        <span className="sr-only">Carregando vídeo…</span>
      </div>
    );
  if (isError || !data)
    return (
      <RetryAlert
        message="Não foi possível carregar o vídeo."
        onRetry={() => refetch()}
      />
    );

  const demo = data.find((candidate) => candidate.isPrimary) ?? data[0];
  if (!demo)
    return (
      <div className="flex flex-col items-start gap-1 rounded-lg bg-gray-100 p-4 dark:bg-gray-800">
        <p className={statusText}>Sem vídeo de demonstração ainda.</p>
        <Link
          href="/videos"
          className="inline-flex min-h-11 items-center text-theme-sm font-medium text-brand-600 underline hover:text-brand-700 dark:text-brand-400"
        >
          Adicionar na biblioteca de vídeos
        </Link>
      </div>
    );
  return <VideoPlayer playback={demo.playback} title={demo.title} />;
}

function Variations({
  baseExerciseId,
  onSelect,
}: {
  baseExerciseId: string;
  onSelect: (exercise: Exercise) => void;
}) {
  const { data, isLoading, isError, refetch } =
    useExerciseVariations(baseExerciseId);

  if (isLoading)
    return (
      <p role="status" className={statusText}>
        Carregando variações…
      </p>
    );
  if (isError || !data)
    return (
      <RetryAlert
        message="Não foi possível carregar as variações."
        onRetry={() => refetch()}
      />
    );
  if (data.items.length === 0)
    return <p className={statusText}>Nenhuma variação ainda.</p>;
  return (
    <ul className="divide-y divide-gray-200 rounded-lg border border-gray-200 dark:divide-stroke-dark dark:border-stroke-dark">
      {data.items.map((variation) => (
        <li key={variation.id}>
          <button
            type="button"
            onClick={() => onSelect(variation)}
            className="flex min-h-11 w-full items-center px-4 py-2 text-left text-theme-sm text-gray-800 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-brand-500 dark:text-white/90 dark:hover:bg-white/[0.04]"
          >
            {variation.name}
          </button>
        </li>
      ))}
    </ul>
  );
}

interface ExerciseDetailModalProps {
  exercise: Exercise | null;
  onClose: () => void;
  onSelect: (exercise: Exercise) => void;
  onCreateVariation: (exercise: Exercise) => void;
  onEdit: (exercise: Exercise) => void;
  onDelete: (exercise: Exercise) => void;
}

export function ExerciseDetailModal({
  exercise,
  onClose,
  onSelect,
  onCreateVariation,
  onEdit,
  onDelete,
}: ExerciseDetailModalProps) {
  const headingId = useId();

  return (
    <Modal
      isOpen={exercise !== null}
      onClose={onClose}
      ariaLabelledBy={headingId}
      className="max-w-2xl mx-4"
    >
      {exercise && (
        <div className="max-h-[90dvh] space-y-5 overflow-y-auto p-6 sm:p-8">
          <div className="pr-10 sm:pr-14">
            <h2
              id={headingId}
              className="text-title-sm font-semibold text-gray-800 dark:text-white/90"
            >
              {exercise.name}
            </h2>
            {exercise.primaryMuscle && exercise.equipment && (
              <p className={statusText}>
                {MUSCLE_LABELS[exercise.primaryMuscle]} ·{" "}
                {EQUIPMENT_LABELS[exercise.equipment]}
                {exercise.baseExerciseId && (
                  <BaseExerciseName id={exercise.baseExerciseId} />
                )}
              </p>
            )}
          </div>

          <DemoVideo key={exercise.id} exerciseId={exercise.id} />

          <section className="space-y-2">
            <h3 className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
              Variações
            </h3>
            <Variations baseExerciseId={exercise.id} onSelect={onSelect} />
          </section>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button onClick={() => onCreateVariation(exercise)}>
              Criar variação
            </Button>
            {exercise.ownerCoachId && (
              <>
                <Button variant="outline" onClick={() => onEdit(exercise)}>
                  Editar
                </Button>
                <Button variant="outline" onClick={() => onDelete(exercise)}>
                  Excluir
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
