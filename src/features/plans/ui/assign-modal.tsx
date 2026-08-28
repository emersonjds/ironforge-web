"use client";

import { useEffect, useId, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAthletes } from "@/entities/athlete";
import DatePicker from "@/components/form/date-picker";
import { lockBodyScroll } from "@/shared/lib/scroll-lock";
import { ApiError } from "@/shared/lib/api/client";
import { InlineError } from "@/shared/ui/inline-error";
import { useToast } from "@/shared/ui/toast";
import { useAssign } from "../api/use-assign";

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

const FormSchema = z.object({
  athleteId: z.string().min(1, "Selecione um aluno"),
  startDate: z.string().min(1, "Informe a data de início"),
  coachNotes: z.string().max(280, "Máx. 280 caracteres").optional(),
});
type FormValues = z.infer<typeof FormSchema>;

interface AssignModalProps {
  templateId: string;
  templateName: string;
  onClose: () => void;
}

export function AssignModal({ templateId, templateName, onClose }: AssignModalProps) {
  const headingId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const { data, isLoading: athletesLoading } = useAthletes("active");
  const activeAthletes = data ?? [];

  const toast = useToast();
  const mutation = useAssign(templateId);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: { athleteId: "", startDate: todayIso(), coachNotes: "" },
  });

  const startDate = watch("startDate");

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

  useEffect(() => lockBodyScroll(), []);

  function handleBackdropClick(e: React.MouseEvent<HTMLDivElement>) {
    if (e.target === e.currentTarget) onClose();
  }

  const onSubmit = (values: FormValues) => {
    mutation.mutate(
      {
        athleteId: values.athleteId,
        startDate: values.startDate,
        coachNotes: values.coachNotes?.trim() || undefined,
      },
      {
        onSuccess: (assignment) => {
          const athlete = activeAthletes.find((a) => a.id === assignment.athleteId);
          toast.success(athlete ? `Treino atribuído a ${athlete.displayName}.` : "Treino atribuído.");
        },
      },
    );
  };

  const isConflict = mutation.error instanceof ApiError && mutation.error.status === 422;

  const assignedAthlete = mutation.isSuccess
    ? activeAthletes.find((a) => a.id === mutation.data.athleteId)
    : undefined;

  return (
    <div
      className="fixed inset-0 z-999999 flex items-center justify-center bg-gray-900/60 p-4"
      onClick={handleBackdropClick}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        className="flex w-full max-w-md flex-col rounded-2xl bg-white shadow-xl dark:bg-gray-900"
        style={{ maxHeight: "90dvh" }}
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4 dark:border-gray-800">
          <div>
            <h2 id={headingId} className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
              Atribuir a um aluno
            </h2>
            <p className="mt-0.5 max-w-xs truncate text-theme-xs text-gray-500 dark:text-gray-400">
              {templateName}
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

        {mutation.isSuccess ? (
          <>
            <div className="flex-1 overflow-y-auto px-6 py-5">
              <div
                role="status"
                aria-live="polite"
                className="flex items-center gap-3 rounded-xl border border-success-200 bg-success-50 p-4 dark:border-success-500/30 dark:bg-success-500/10"
              >
                <svg className="h-5 w-5 shrink-0 text-success-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <p className="text-theme-sm font-medium text-success-700 dark:text-success-400">
                  {assignedAthlete
                    ? `Treino atribuído a ${assignedAthlete.displayName}.`
                    : "Treino atribuído com sucesso."}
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
          <form onSubmit={handleSubmit(onSubmit)} className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              <div>
                <label htmlFor="assign-athlete" className="mb-1.5 block text-theme-xs font-medium text-gray-700 dark:text-gray-300">
                  Aluno
                </label>
                <select
                  id="assign-athlete"
                  {...register("athleteId")}
                  aria-invalid={!!errors.athleteId}
                  disabled={athletesLoading}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-theme-sm text-gray-800 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-400/30 dark:border-gray-700 dark:bg-gray-800 dark:text-white/90"
                >
                  <option value="">
                    {athletesLoading ? "Carregando alunos…" : "Selecione um aluno"}
                  </option>
                  {activeAthletes.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.displayName}
                    </option>
                  ))}
                </select>
                {errors.athleteId && (
                  <p role="alert" className="mt-1 text-theme-xs text-error-500">
                    {errors.athleteId.message}
                  </p>
                )}
                {!athletesLoading && activeAthletes.length === 0 && (
                  <p className="mt-1 text-theme-xs text-gray-500 dark:text-gray-400">
                    Nenhum aluno ativo para atribuir.
                  </p>
                )}
              </div>

              <div>
                <DatePicker
                  id="assign-start-date"
                  label="Data de início"
                  value={startDate}
                  onChange={(isoDate) => setValue("startDate", isoDate, { shouldValidate: true })}
                  required
                  error={errors.startDate?.message}
                />
              </div>

              <div>
                <label htmlFor="assign-notes" className="mb-1.5 block text-theme-xs font-medium text-gray-700 dark:text-gray-300">
                  Observações do coach <span className="font-normal text-gray-400">(opcional)</span>
                </label>
                <textarea
                  id="assign-notes"
                  {...register("coachNotes")}
                  rows={3}
                  maxLength={280}
                  placeholder="Ex.: Focar em técnica na primeira semana…"
                  className="w-full resize-none rounded-lg border border-gray-200 bg-white px-3 py-2 text-theme-sm text-gray-800 placeholder-gray-400 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-400/30 dark:border-gray-700 dark:bg-gray-800 dark:text-white/90"
                />
              </div>

              {mutation.isError && (
                <InlineError>
                  {isConflict
                    ? "Este aluno já possui um plano ativo."
                    : "Não foi possível atribuir. Tente novamente."}
                </InlineError>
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
                disabled={mutation.isPending || activeAthletes.length === 0}
                className="rounded-lg bg-brand-500 px-4 py-2 text-theme-sm font-medium text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {mutation.isPending ? "Atribuindo…" : "Atribuir"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
