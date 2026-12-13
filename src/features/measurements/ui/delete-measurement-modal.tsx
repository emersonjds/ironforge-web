"use client";

import { Modal } from "@/components/ui/modal";
import type { Measurement } from "@/entities/measurement";
import { InlineError } from "@/shared/ui/inline-error";
import { useToast } from "@/shared/ui/toast";
import { useDeleteMeasurement } from "../api/use-delete-measurement";
import { formatDate } from "../lib/format";

interface DeleteMeasurementModalProps {
  athleteId: string;
  measurement: Measurement | null;
  onClose: () => void;
}

export function DeleteMeasurementModal({ athleteId, measurement, onClose }: DeleteMeasurementModalProps) {
  const mutation = useDeleteMeasurement(athleteId);
  const toast = useToast();

  function handleClose() {
    mutation.reset();
    onClose();
  }

  function handleConfirm() {
    if (!measurement) return;
    mutation.mutate(measurement.id, {
      onSuccess: () => {
        handleClose();
        toast.success("Medida apagada.");
      },
    });
  }

  return (
    <Modal
      isOpen={measurement !== null}
      onClose={handleClose}
      ariaLabelledBy="delete-measurement-title"
      className="max-w-md mx-4"
    >
      <div className="p-6 sm:p-8">
        <h2
          id="delete-measurement-title"
          className="text-title-sm font-semibold text-gray-800 dark:text-white/90"
        >
          Apagar medida
        </h2>
        <p className="mt-2 text-theme-sm text-gray-500 dark:text-gray-400">
          Apagar a medida de{" "}
          <span className="font-semibold text-gray-800 dark:text-white/90">
            {measurement ? formatDate(measurement.measuredAt) : ""}
          </span>
          ? Essa ação não pode ser desfeita.
        </p>

        {mutation.isError && <InlineError>Não foi possível apagar. Tente novamente.</InlineError>}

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
            {mutation.isPending ? "Apagando…" : "Apagar medida"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
