"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";
import DatePicker from "@/components/form/date-picker";
import Label from "@/components/form/Label";
import Select from "@/components/form/Select";
import Button from "@/components/ui/button/Button";
import { Modal } from "@/components/ui/modal";
import type { Assignment } from "@/entities/plan";
import { updateAssignment } from "@/shared/lib/api/assignments";
import { assignPlanTemplate, getPlanTemplates } from "@/shared/lib/api/plans";
import { InlineError } from "@/shared/ui/inline-error";
import { useToast } from "@/shared/ui/toast";

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

interface SwitchPlanModalProps {
  athleteId: string;
  athleteName: string;
  currentAssignment: Assignment | null;
  onClose: () => void;
}

export function SwitchPlanModal({
  athleteId,
  athleteName,
  currentAssignment,
  onClose,
}: SwitchPlanModalProps) {
  const headingId = useId();
  const qc = useQueryClient();
  const toast = useToast();

  const [templateId, setTemplateId] = useState("");
  const [startDate, setStartDate] = useState(todayIso());

  const { data: templatesData, isLoading: templatesLoading } = useQuery({
    queryKey: ["coach", "plan-templates"],
    queryFn: () => getPlanTemplates(),
  });
  const templates = templatesData?.items ?? [];

  const switchMutation = useMutation({
    mutationFn: async () => {
      const created = await assignPlanTemplate(templateId, {
        athleteId,
        startDate,
      });
      if (currentAssignment) {
        await updateAssignment(currentAssignment.id, { status: "archived" });
      }
      return created;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["coach", "assignments"] });
      toast.success(currentAssignment ? "Plano trocado." : "Plano atribuído.");
      onClose();
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!templateId) return;
    switchMutation.mutate();
  }

  return (
    <Modal
      isOpen
      onClose={onClose}
      className="max-w-md mx-4"
      ariaLabelledBy={headingId}
    >
      <div className="flex max-h-[90dvh] flex-col">
        <div className="border-b border-gray-200 px-6 py-4 pr-14 dark:border-gray-800">
          <h2
            id={headingId}
            className="text-theme-sm font-semibold text-gray-800 dark:text-white/90"
          >
            {currentAssignment ? "Trocar plano" : "Atribuir plano"}
          </h2>
          <p className="mt-0.5 max-w-xs truncate text-theme-xs text-gray-500 dark:text-gray-400">
            {athleteName}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
            {currentAssignment && (
              <p className="text-theme-xs text-gray-500 dark:text-gray-400">
                O plano atual (
                <span className="font-medium text-gray-700 dark:text-gray-300">
                  {currentAssignment.name}
                </span>
                ) será arquivado ao confirmar. O histórico de treino registrado
                não é apagado.
              </p>
            )}

            <div>
              <Label htmlFor="switch-plan-template">Nova ficha</Label>
              <Select
                id="switch-plan-template"
                value={templateId}
                onChange={setTemplateId}
                disabled={templatesLoading}
                placeholder={
                  templatesLoading
                    ? "Carregando fichas…"
                    : "Selecione uma ficha"
                }
                options={templates.map((t) => ({ value: t.id, label: t.name }))}
              />
            </div>

            <DatePicker
              id="switch-plan-start-date"
              label="Data de início"
              value={startDate}
              onChange={setStartDate}
              required
            />

            {switchMutation.isError && (
              <InlineError>
                Não foi possível salvar. Tente novamente.
              </InlineError>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-gray-200 px-6 py-4 dark:border-gray-800">
            <Button type="button" size="sm" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={switchMutation.isPending || !templateId}
            >
              {switchMutation.isPending
                ? "Salvando…"
                : currentAssignment
                  ? "Trocar plano"
                  : "Atribuir plano"}
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
