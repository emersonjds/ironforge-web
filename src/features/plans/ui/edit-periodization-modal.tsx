"use client";

import { useId, useState } from "react";
import Button from "@/components/ui/button/Button";
import { Modal } from "@/components/ui/modal";
import type { Assignment, WeekConfig } from "@/entities/plan";
import { InlineError } from "@/shared/ui/inline-error";
import { useToast } from "@/shared/ui/toast";
import { useUpdateAssignmentWeeks } from "../api/use-update-assignment-weeks";
import { WeekConfigsEditor } from "./week-configs-editor";

interface EditPeriodizationModalProps {
  assignment: Assignment;
  onClose: () => void;
}

export function EditPeriodizationModal({
  assignment,
  onClose,
}: EditPeriodizationModalProps) {
  const headingId = useId();
  const [weekConfigs, setWeekConfigs] = useState<WeekConfig[]>(
    assignment.weekConfigs,
  );
  const mutation = useUpdateAssignmentWeeks();
  const toast = useToast();

  function handleSave() {
    mutation.mutate(
      { id: assignment.id, weekConfigs },
      {
        onSuccess: () => {
          onClose();
          toast.success("Periodização salva.");
        },
      },
    );
  }

  return (
    <Modal
      isOpen
      onClose={onClose}
      className="max-w-lg mx-4"
      ariaLabelledBy={headingId}
    >
      <div className="flex max-h-[90dvh] flex-col">
        <div className="border-b border-gray-200 px-6 py-4 pr-14 dark:border-gray-800">
          <h2
            id={headingId}
            className="text-theme-sm font-semibold text-gray-800 dark:text-white/90"
          >
            Editar periodização
          </h2>
          <p className="mt-0.5 truncate text-theme-xs text-gray-500 dark:text-gray-400">
            {assignment.name}
          </p>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          <WeekConfigsEditor
            weeks={assignment.weeks}
            value={weekConfigs}
            onChange={setWeekConfigs}
            defaultOpen
          />
          {mutation.isError && (
            <InlineError>Não foi possível salvar a periodização.</InlineError>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-gray-200 px-6 py-4 dark:border-gray-800">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onClose}
            disabled={mutation.isPending}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? "Salvando…" : "Salvar"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
