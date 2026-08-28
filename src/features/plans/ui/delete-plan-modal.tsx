"use client";

import { useId } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Modal } from "@/components/ui/modal";
import { deletePlanTemplate } from "@/shared/lib/api/plans";
import { InlineError } from "@/shared/ui/inline-error";
import { useToast } from "@/shared/ui/toast";

export interface DeletePlanTarget {
  id: string;
  name: string;
}

interface DeletePlanModalProps {
  template: DeletePlanTarget | null;
  onClose: () => void;
}

export function DeletePlanModal({ template, onClose }: DeletePlanModalProps) {
  const headingId = useId();
  const qc = useQueryClient();
  const toast = useToast();

  const mutation = useMutation({
    mutationFn: deletePlanTemplate,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["coach", "plan-templates"] }),
  });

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
        <h2 id={headingId} className="text-title-sm font-semibold text-gray-800 dark:text-white/90">
          Excluir ficha
        </h2>
        <p className="mt-2 text-theme-sm text-gray-500 dark:text-gray-400">
          Tem certeza que quer excluir{" "}
          <span className="font-semibold text-gray-800 dark:text-white/90">{template?.name}</span>? Essa
          ação não pode ser desfeita.
        </p>

        {mutation.isError && <InlineError>Não foi possível excluir a ficha. Tente novamente.</InlineError>}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={handleClose}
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
            {mutation.isPending ? "Excluindo…" : "Excluir"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
