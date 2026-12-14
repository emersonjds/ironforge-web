"use client";

import Button from "@/components/ui/button/Button";
import { Modal } from "@/components/ui/modal";
import type { Assignment } from "@/entities/plan";
import { InlineError } from "@/shared/ui/inline-error";
import { useToast } from "@/shared/ui/toast";
import { useDeleteAssignment } from "../api/use-delete-assignment";

interface CancelAssignmentModalProps {
  assignment: Assignment | null;
  onClose: () => void;
}

export function CancelAssignmentModal({
  assignment,
  onClose,
}: CancelAssignmentModalProps) {
  const mutation = useDeleteAssignment();
  const toast = useToast();

  function handleConfirm() {
    if (!assignment) return;

    mutation.mutate(assignment.id, {
      onSuccess: () => {
        mutation.reset();
        onClose();
        toast.success("Plano cancelado.");
      },
    });
  }

  return (
    <Modal
      isOpen={assignment !== null}
      onClose={onClose}
      className="max-w-md mx-4"
    >
      <div className="p-6 sm:p-8">
        <h2 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">
          Cancelar plano
        </h2>
        <p className="mt-2 text-theme-sm text-gray-500 dark:text-gray-400">
          Cancelar{" "}
          <span className="font-semibold text-gray-800 dark:text-white/90">
            {assignment?.name}
          </span>
          ? O aluno deixa de ver este plano como ativo.
        </p>
        <p className="mt-2 text-theme-xs text-gray-500 dark:text-gray-400">
          O histórico de treinos já registrados por este aluno não é apagado.
        </p>

        {mutation.isError && (
          <InlineError>Não foi possível cancelar. Tente novamente.</InlineError>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={mutation.isPending}
            className="btn-outline px-4 py-2.5 text-theme-sm disabled:opacity-50"
          >
            Voltar
          </button>
          <Button
            variant="destructive"
            size="sm"
            type="button"
            onClick={handleConfirm}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? "Cancelando…" : "Cancelar plano"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
