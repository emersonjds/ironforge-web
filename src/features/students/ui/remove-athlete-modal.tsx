"use client";

import Button from "@/components/ui/button/Button";
import { Modal } from "@/components/ui/modal";
import type { Athlete } from "@/entities/athlete";
import { InlineError } from "@/shared/ui/inline-error";
import { useToast } from "@/shared/ui/toast";
import { useDeleteAthlete } from "../api/use-delete-athlete";

interface RemoveAthleteModalProps {
  athlete: Athlete | null;
  onClose: () => void;
  /** Chamado após a remoção ter sucesso — quem chama decide para onde ir. */
  onRemoved?: () => void;
}

export function RemoveAthleteModal({
  athlete,
  onClose,
  onRemoved,
}: RemoveAthleteModalProps) {
  const mutation = useDeleteAthlete();
  const toast = useToast();

  function handleConfirm() {
    if (!athlete) return;

    mutation.mutate(athlete.id, {
      onSuccess: () => {
        mutation.reset();
        onClose();
        toast.success("Aluno removido.");
        onRemoved?.();
      },
    });
  }

  return (
    <Modal
      isOpen={athlete !== null}
      onClose={onClose}
      className="max-w-md mx-4"
    >
      <div className="p-6 sm:p-8">
        <h2 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">
          Remover aluno
        </h2>
        <p className="mt-2 text-theme-sm text-gray-500 dark:text-gray-400">
          Tem certeza que quer remover{" "}
          <span className="font-semibold text-gray-800 dark:text-white/90">
            {athlete?.displayName}
          </span>
          ? Essa ação não pode ser desfeita.
        </p>

        {mutation.isError && (
          <InlineError>Não foi possível remover. Tente novamente.</InlineError>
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
          <Button
            variant="destructive"
            size="sm"
            type="button"
            onClick={handleConfirm}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? "Removendo…" : "Remover"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
