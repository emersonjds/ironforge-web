"use client";

import { useId } from "react";
import Button from "@/components/ui/button/Button";
import { Modal } from "@/components/ui/modal";
import { InlineError } from "@/shared/ui/inline-error";
import { useToast } from "@/shared/ui/toast";
import { useDeleteDietTemplate } from "../api/use-delete-diet-template";

export interface DeleteDietTarget {
  id: string;
  name: string;
}

interface DeleteDietModalProps {
  template: DeleteDietTarget | null;
  onClose: () => void;
}

export function DeleteDietModal({ template, onClose }: DeleteDietModalProps) {
  const headingId = useId();
  const toast = useToast();
  const mutation = useDeleteDietTemplate();

  function handleClose() {
    mutation.reset();
    onClose();
  }

  function handleConfirm() {
    if (!template) return;
    mutation.mutate(template.id, {
      onSuccess: () => {
        handleClose();
        toast.success("Ficha excluída.");
      },
    });
  }

  return (
    <Modal
      isOpen={template !== null}
      onClose={handleClose}
      ariaLabelledBy={headingId}
      className="max-w-md mx-4"
    >
      <div className="p-6 sm:p-8">
        <h2
          id={headingId}
          className="text-title-sm font-semibold text-gray-800 dark:text-white/90"
        >
          Excluir ficha
        </h2>
        <p className="mt-2 text-theme-sm text-gray-500 dark:text-gray-400">
          Tem certeza que quer excluir{" "}
          <span className="font-semibold text-gray-800 dark:text-white/90">
            {template?.name}
          </span>
          ? Alunos que já receberam essa dieta não são afetados — a cópia deles
          continua intacta. Essa ação não pode ser desfeita.
        </p>

        {mutation.isError && (
          <InlineError>
            Não foi possível excluir a ficha. Tente novamente.
          </InlineError>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={handleClose}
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
            {mutation.isPending ? "Excluindo…" : "Excluir"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
