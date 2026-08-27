"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getPlanTemplates } from "@/shared/lib/api/plans";
import { assignPlanTemplate } from "@/shared/lib/api/plans";
import { updateAssignment } from "@/shared/lib/api/assignments";
import type { Assignment } from "@/entities/plan";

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

  const [templateId, setTemplateId] = useState("");
  const [startDate, setStartDate] = useState(todayIso());
  const [success, setSuccess] = useState(false);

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
      setSuccess(true);
      void qc.invalidateQueries({ queryKey: ["coach", "assignments"] });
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/60 p-4"
      onClick={handleBackdropClick}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        className="flex w-full max-w-md flex-col rounded-2xl bg-white shadow-xl dark:bg-gray-900"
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

        {success ? (
          <>
            <div className="px-6 py-5">
              <div
                role="status"
                aria-live="polite"
                className="flex items-center gap-3 rounded-xl border border-success-200 bg-success-50 p-4 dark:border-success-500/30 dark:bg-success-500/10"
              >
                <svg className="h-5 w-5 shrink-0 text-success-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <p className="text-theme-sm font-medium text-success-700 dark:text-success-400">
                  {currentAssignment ? "Plano trocado com sucesso." : "Plano atribuído com sucesso."}
                </p>
              </div>
            </div>
            <div className="flex justify-end border-t border-gray-200 px-6 py-4 dark:border-gray-800">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-brand-500 px-4 py-2 text-theme-sm font-medium text-white hover:bg-brand-600"
              >
                Concluir
              </button>
            </div>
          </>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="space-y-5 px-6 py-5">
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
                <label
                  htmlFor="switch-plan-start-date"
                  className="mb-1.5 block text-theme-xs font-medium text-gray-700 dark:text-gray-300"
                >
                  Data de início
                </label>
                <input
                  id="switch-plan-start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-theme-sm text-gray-800 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-400/30 dark:border-gray-700 dark:bg-gray-800 dark:text-white/90"
                />
              </div>

              {switchMutation.isError && (
                <p role="alert" className="text-theme-sm text-error-600 dark:text-error-400">
                  {switchMutation.error?.message ?? "Não foi possível salvar. Tente novamente."}
                </p>
              )}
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
        )}
      </div>
    </div>
  );
}
