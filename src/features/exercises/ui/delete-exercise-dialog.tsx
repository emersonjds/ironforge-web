"use client";

import { useId } from "react";
import Button from "@/components/ui/button/Button";
import { Modal } from "@/components/ui/modal";
import type { Exercise } from "@/entities/exercise";
import { InlineError } from "@/shared/ui/inline-error";
import { useToast } from "@/shared/ui/toast";
import { useDeleteExercise } from "../api/use-exercise-mutations";

interface DeleteExerciseDialogProps {
  exercise: Exercise | null;
  onClose: () => void;
}

export function DeleteExerciseDialog({
  exercise,
  onClose,
}: DeleteExerciseDialogProps) {
  const headingId = useId();
  const toast = useToast();
  const mutation = useDeleteExercise();

  function handleClose() {
    mutation.reset();
    onClose();
  }

  function handleConfirm() {
    if (!exercise) return;
    mutation.mutate(exercise.id, {
      onSuccess: () => {
        toast.success("Exercício excluído.");
        handleClose();
      },
    });
  }

  return (
    <Modal
      isOpen={exercise !== null}
      onClose={handleClose}
      ariaLabelledBy={headingId}
      className="max-w-md mx-4"
    >
      <div className="p-6 sm:p-8">
        <h2
          id={headingId}
          className="text-title-sm font-semibold text-gray-800 dark:text-white/90"
        >
          Excluir exercício
        </h2>
        <p className="mt-2 text-theme-sm text-gray-500 dark:text-gray-400">
          Tem certeza que quer excluir{" "}
          <span className="font-semibold text-gray-800 dark:text-white/90">
            {exercise?.name}
          </span>
          ? Ele sai do catálogo e do seletor de treinos.
        </p>
        <p className="mt-2 text-theme-sm text-gray-500 dark:text-gray-400">
          Planos já atribuídos não mudam. Modelos que usam este exercício
          continuam com ele.
        </p>

        {mutation.isError && (
          <InlineError>Não foi possível excluir. Tente novamente.</InlineError>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={handleClose}
            disabled={mutation.isPending}
            className="btn-outline min-h-11 px-4 py-2.5 text-theme-sm disabled:opacity-50"
          >
            Cancelar
          </button>
          <Button
            variant="destructive"
            size="sm"
            type="button"
            onClick={handleConfirm}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? "Excluindo…" : "Excluir"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
