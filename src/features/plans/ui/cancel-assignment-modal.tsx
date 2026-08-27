"use client";

import { Modal } from "@/components/ui/modal";
import type { Assignment } from "@/entities/plan";
import { useDeleteAssignment } from "../api/use-delete-assignment";

interface CancelAssignmentModalProps {
  assignment: Assignment | null;
  onClose: () => void;
}

export function CancelAssignmentModal({ assignment, onClose }: CancelAssignmentModalProps) {
  const mutation = useDeleteAssignment();

  async function handleConfirm() {
    if (!assignment) return;
    await mutation.mutateAsync(assignment.id);
    mutation.reset();
    onClose();
  }

  return (
    <Modal isOpen={assignment !== null} onClose={onClose} className="max-w-md mx-4">
      <div className="p-6 sm:p-8">
        <h2 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">Cancelar plano</h2>
        <p className="mt-2 text-theme-sm text-gray-500 dark:text-gray-400">
          Cancelar{" "}
          <span className="font-semibold text-gray-800 dark:text-white/90">{assignment?.name}</span>? O aluno deixa
          de ver este plano como ativo.
        </p>
        <p className="mt-2 text-theme-xs text-gray-500 dark:text-gray-400">
          O histórico de treinos já registrados por este aluno não é apagado.
        </p>

        {mutation.isError && (
          <p role="alert" className="mt-4 text-theme-sm text-error-600 dark:text-error-400">
            Não foi possível cancelar. Tente novamente.
          </p>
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
          <button
            type="button"
            onClick={handleConfirm}
            disabled={mutation.isPending}
            className="rounded-lg bg-error-600 px-4 py-2.5 text-theme-sm font-medium text-white hover:bg-error-700 disabled:opacity-50 dark:bg-error-500 dark:hover:bg-error-600"
          >
            {mutation.isPending ? "Cancelando…" : "Cancelar plano"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
