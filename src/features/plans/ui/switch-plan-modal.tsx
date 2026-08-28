"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getPlanTemplates } from "@/shared/lib/api/plans";
import { assignPlanTemplate } from "@/shared/lib/api/plans";
import { updateAssignment } from "@/shared/lib/api/assignments";
import DatePicker from "@/components/form/date-picker";
import type { Assignment } from "@/entities/plan";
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

export function SwitchPlanModal({ athleteId, athleteName, currentAssignment, onClose }: SwitchPlanModalProps) {
  const headingId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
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
      const created = await assignPlanTemplate(templateId, { athleteId, startDate });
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

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => previouslyFocused?.focus();
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  function handleBackdropClick(e: React.MouseEvent<HTMLDivElement>) {
    if (e.target === e.currentTarget) onClose();
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!templateId) return;
    switchMutation.mutate();
  }

  return (
    <div
      className="fixed inset-0 z-999999 flex items-center justify-center bg-gray-900/60 p-4"
      onClick={handleBackdropClick}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        className="flex w-full max-w-md flex-col rounded-2xl bg-white shadow-xl dark:bg-gray-900"
        style={{ maxHeight: "90dvh" }}
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4 dark:border-gray-800">
          <div>
            <h2 id={headingId} className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
              {currentAssignment ? "Trocar plano" : "Atribuir plano"}
            </h2>
            <p className="mt-0.5 max-w-xs truncate text-theme-xs text-gray-500 dark:text-gray-400">
              {athleteName}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-gray-300"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
            {currentAssignment && (
              <p className="text-theme-xs text-gray-500 dark:text-gray-400">
                O plano atual (
                <span className="font-medium text-gray-700 dark:text-gray-300">{currentAssignment.name}</span>)
                será arquivado ao confirmar. O histórico de treino registrado não é apagado.
              </p>
            )}

            <div>
              <label
                htmlFor="switch-plan-template"
                className="mb-1.5 block text-theme-xs font-medium text-gray-700 dark:text-gray-300"
              >
                Nova ficha
              </label>
              <select
                id="switch-plan-template"
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
                disabled={templatesLoading}
                required
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-theme-sm text-gray-800 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-400/30 dark:border-gray-700 dark:bg-gray-800 dark:text-white/90"
              >
                <option value="">{templatesLoading ? "Carregando fichas…" : "Selecione uma ficha"}</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <DatePicker
                id="switch-plan-start-date"
                label="Data de início"
                value={startDate}
                onChange={setStartDate}
                required
              />
            </div>

            {switchMutation.isError && <InlineError>Não foi possível salvar. Tente novamente.</InlineError>}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-gray-200 px-6 py-4 dark:border-gray-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-200 px-4 py-2 text-theme-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={switchMutation.isPending || !templateId}
              className="rounded-lg bg-brand-500 px-4 py-2 text-theme-sm font-medium text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {switchMutation.isPending ? "Salvando…" : currentAssignment ? "Trocar plano" : "Atribuir plano"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
