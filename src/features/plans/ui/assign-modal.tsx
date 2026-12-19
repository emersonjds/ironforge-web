"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useId, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import DatePicker from "@/components/form/date-picker";
import Input from "@/components/form/input/InputField";
import TextArea from "@/components/form/input/TextArea";
import Label from "@/components/form/Label";
import Select from "@/components/form/Select";
import Button from "@/components/ui/button/Button";
import { Modal } from "@/components/ui/modal";
import { useAthletes } from "@/entities/athlete";
import type { WeekConfig } from "@/entities/plan";
import { ApiError } from "@/shared/lib/api/client";
import { lockBodyScroll } from "@/shared/lib/scroll-lock";
import { InlineError } from "@/shared/ui/inline-error";
import { useToast } from "@/shared/ui/toast";
import { useAssign } from "../api/use-assign";
import { WeekConfigsEditor } from "./week-configs-editor";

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
  weeks: number;
  onClose: () => void;
}

export function AssignModal({
  templateId,
  templateName,
  weeks,
  onClose,
}: AssignModalProps) {
  const headingId = useId();
  const [weekConfigs, setWeekConfigs] = useState<WeekConfig[]>([]);

  const [search, setSearch] = useState("");
  const {
    items: activeAthletes,
    isLoading: athletesLoading,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useAthletes({ status: "active", search });

  const toast = useToast();
  const mutation = useAssign(templateId);

  const {
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: { athleteId: "", startDate: todayIso(), coachNotes: "" },
  });

  const startDate = watch("startDate");
  const athleteId = watch("athleteId");

  useEffect(() => lockBodyScroll(), []);

  useEffect(() => {
    if (
      athleteId &&
      !athletesLoading &&
      !activeAthletes.some((athlete) => athlete.id === athleteId)
    ) {
      setValue("athleteId", "");
    }
  }, [athleteId, athletesLoading, activeAthletes, setValue]);

  const onSubmit = (values: FormValues) => {
    mutation.mutate(
      {
        athleteId: values.athleteId,
        startDate: values.startDate,
        coachNotes: values.coachNotes?.trim() || undefined,
        ...(weekConfigs.length > 0 && { weekConfigs }),
      },
      {
        onSuccess: (assignment) => {
          const athlete = activeAthletes.find(
            (a) => a.id === assignment.athleteId,
          );
          toast.success(
            athlete
              ? `Treino atribuído a ${athlete.displayName}.`
              : "Treino atribuído.",
          );
        },
      },
    );
  };

  const isConflict =
    mutation.error instanceof ApiError && mutation.error.status === 422;
  const assignedAthlete = mutation.isSuccess
    ? activeAthletes.find((a) => a.id === mutation.data.athleteId)
    : undefined;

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
            Atribuir a um aluno
          </h2>
          <p className="mt-0.5 max-w-xs truncate text-theme-xs text-gray-500 dark:text-gray-400">
            {templateName}
          </p>
        </div>

        {mutation.isSuccess ? (
          <>
            <div className="flex-1 overflow-y-auto px-6 py-5">
              <div
                role="status"
                aria-live="polite"
                className="flex items-center gap-3 rounded-xl border border-success-200 bg-success-50 p-4 dark:border-success-500/30 dark:bg-success-500/10"
              >
                <svg
                  className="h-5 w-5 shrink-0 text-success-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
                <p className="text-theme-sm font-medium text-success-700 dark:text-success-400">
                  {assignedAthlete
                    ? `Treino atribuído a ${assignedAthlete.displayName}.`
                    : "Treino atribuído com sucesso."}
                </p>
              </div>
            </div>
            <div className="flex justify-end border-t border-gray-200 px-6 py-4 dark:border-gray-800">
              <Button size="sm" onClick={onClose}>
                Concluir
              </Button>
            </div>
          </>
        ) : (
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              <div>
                <Label htmlFor="assign-athlete-search" className="sr-only">
                  Buscar aluno
                </Label>
                <Input
                  id="assign-athlete-search"
                  type="search"
                  placeholder="Buscar aluno…"
                  maxLength={100}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") event.preventDefault();
                  }}
                  className="mb-3"
                />
                <Label htmlFor="assign-athlete">Aluno</Label>
                <Select
                  id="assign-athlete"
                  value={athleteId}
                  onChange={(value) =>
                    setValue("athleteId", value, { shouldValidate: true })
                  }
                  disabled={athletesLoading}
                  placeholder={
                    athletesLoading
                      ? "Carregando alunos…"
                      : "Selecione um aluno"
                  }
                  options={activeAthletes.map((a) => ({
                    value: a.id,
                    label: a.displayName,
                  }))}
                />
                {errors.athleteId && (
                  <p role="alert" className="mt-1 text-theme-xs text-error-500">
                    {errors.athleteId.message}
                  </p>
                )}
                {!athletesLoading && activeAthletes.length === 0 && (
                  <p className="mt-1 text-theme-xs text-gray-500 dark:text-gray-400">
                    {search
                      ? "Nenhum aluno encontrado."
                      : "Nenhum aluno ativo para atribuir."}
                  </p>
                )}
                {hasNextPage && !athletesLoading && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-2 w-full"
                    disabled={isFetchingNextPage}
                    onClick={() => fetchNextPage()}
                  >
                    {isFetchingNextPage ? "Carregando…" : "Carregar mais"}
                  </Button>
                )}
              </div>

              <DatePicker
                id="assign-start-date"
                label="Data de início"
                value={startDate}
                onChange={(isoDate) =>
                  setValue("startDate", isoDate, { shouldValidate: true })
                }
                required
                error={errors.startDate?.message}
              />

              <div>
                <Label htmlFor="assign-notes">
                  Observações do coach{" "}
                  <span className="font-normal text-gray-400">(opcional)</span>
                </Label>
                <TextArea
                  id="assign-notes"
                  value={watch("coachNotes")}
                  onChange={(value) => setValue("coachNotes", value)}
                  rows={3}
                  maxLength={280}
                  placeholder="Ex.: Focar em técnica na primeira semana…"
                />
              </div>

              <WeekConfigsEditor
                weeks={weeks}
                value={weekConfigs}
                onChange={setWeekConfigs}
              />

              {mutation.isError && (
                <InlineError>
                  {isConflict
                    ? "Este aluno já possui um plano ativo."
                    : "Não foi possível atribuir. Tente novamente."}
                </InlineError>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-gray-200 px-6 py-4 dark:border-gray-800">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={onClose}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={mutation.isPending || activeAthletes.length === 0}
              >
                {mutation.isPending ? "Atribuindo…" : "Atribuir"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
}
