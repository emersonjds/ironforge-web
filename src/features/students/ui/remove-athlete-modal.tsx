"use client";

import { Modal } from "@/components/ui/modal";
import type { Athlete } from "@/entities/athlete";
import { useDeleteAthlete } from "../api/use-delete-athlete";

interface RemoveAthleteModalProps {
  athlete: Athlete | null;
  onClose: () => void;
}

export function RemoveAthleteModal({ athlete, onClose }: RemoveAthleteModalProps) {
  const mutation = useDeleteAthlete();

  async function handleConfirm() {
    if (!athlete) return;
    await mutation.mutateAsync(athlete.id);
    mutation.reset();
    onClose();
  }

  return (
    <Modal isOpen={athlete !== null} onClose={onClose} className="max-w-md mx-4">
      <div className="p-6 sm:p-8">
        <h2 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">Remover aluno</h2>
        <p className="mt-2 text-theme-sm text-gray-500 dark:text-gray-400">
          Tem certeza que quer remover{" "}
          <span className="font-semibold text-gray-800 dark:text-white/90">{athlete?.displayName}</span>? Essa
          ação não pode ser desfeita.
        </p>

        {mutation.isError && (
          <p role="alert" className="mt-4 text-theme-sm text-error-600 dark:text-error-400">
            Não foi possível remover. Tente novamente.
          </p>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={mutation.isPending}
            className="btn-outline px-4 py-2.5 text-theme-sm disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={mutation.isPending}
            className="rounded-lg bg-error-600 px-4 py-2.5 text-theme-sm font-medium text-white hover:bg-error-700 disabled:opacity-50 dark:bg-error-500 dark:hover:bg-error-600"
          >
            {mutation.isPending ? "Removendo…" : "Remover"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
