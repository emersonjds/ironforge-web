"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Controller,
  FormProvider,
  useFieldArray,
  useForm,
  useFormContext,
  useWatch,
} from "react-hook-form";
import { z } from "zod";
import { ExercisePicker } from "@/entities/exercise";
import type { PlanTemplateInput } from "@/entities/plan";
import {
  GOAL_LABEL,
  LEVEL_LABEL,
  PlanGoalSchema,
  PlanLevelSchema,
} from "@/entities/plan";
import { getExercise } from "@/shared/lib/api/exercises";
import {
  createPlanTemplate,
  getPlanTemplate,
  updatePlanTemplate,
} from "@/shared/lib/api/plans";
import { InlineError } from "@/shared/ui/inline-error";
import { useToast } from "@/shared/ui/toast";

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;
const WEEKDAY_LABEL: Record<number, string> = {
  1: "Seg",
  2: "Ter",
  3: "Qua",
  4: "Qui",
  5: "Sex",
  6: "Sáb",
  7: "Dom",
};

// ---------------------------------------------------------------------------
// Form schema — RHF + Zod. `order`/`slotIndex` não entram no form: são
// derivados da posição no array no momento do submit.
// ---------------------------------------------------------------------------

const ExerciseFormSchema = z
  .object({
    // ponytail: superset só pode referenciar exercícios já persistidos (com id
    // real do servidor) — linkar duas linhas novas na mesma criação exigiria
    // ids provisórios que a API não aceita. savedId carrega esse id quando existe.
    savedId: z.string().optional(),
    exerciseId: z.string().min(1, "Selecione um exercício"),
    targetSets: z.number().int().min(1, "Mín. 1"),
    repRangeMin: z.number().int().min(1, "Mín. 1"),
    repRangeMax: z.number().int().min(1, "Mín. 1"),
    restSeconds: z.number().int().min(0, "Não pode ser negativo"),
    targetRir: z.number().int().min(0, "Mín. 0").max(10, "Máx. 10"),
    isSupersetWith: z.string().nullable(),
    coachNote: z.string(),
  })
  .refine((v) => v.repRangeMax >= v.repRangeMin, {
    message: "Deve ser ≥ mínimo",
    path: ["repRangeMax"],
  });

const DayFormSchema = z.object({
  slotLabel: z.string().min(1, "Obrigatório"),
  name: z.string().min(1, "Nomeie o dia"),
  targetDaysOfWeek: z.array(z.number().int()),
  exercises: z.array(ExerciseFormSchema),
});

const FormSchema = z.object({
  name: z.string().min(1, "Informe o nome"),
  weeks: z.number().int().min(1, "Mín. 1 semana").max(52, "Máx. 52 semanas"),
  targetLevel: PlanLevelSchema,
  targetGoal: PlanGoalSchema,
  description: z.string(),
  days: z.array(DayFormSchema),
});
type FormValues = z.infer<typeof FormSchema>;
type ExerciseFormValue = FormValues["days"][number]["exercises"][number];

function letterFor(index: number): string {
  return String.fromCharCode(65 + index);
}

function makeDay(index: number): FormValues["days"][number] {
  return {
    slotLabel: letterFor(index),
    name: `Dia ${letterFor(index)}`,
    targetDaysOfWeek: [],
    exercises: [],
  };
}

function useExerciseNames(ids: string[]): Map<string, string> {
  const unique = Array.from(new Set(ids.filter(Boolean)));
  const results = useQueries({
    queries: unique.map((id) => ({
      queryKey: ["exercise", id],
      queryFn: () => getExercise(id),
      staleTime: Infinity,
    })),
  });
  const map = new Map<string, string>();
  unique.forEach((id, i) => {
    const name = results[i]?.data?.name;
    if (name) map.set(id, name);
  });
  return map;
}

function makeExercise(exerciseId: string): ExerciseFormValue {
  return {
    exerciseId,
    targetSets: 3,
    repRangeMin: 8,
    repRangeMax: 12,
    restSeconds: 90,
    targetRir: 2,
    isSupersetWith: null,
    coachNote: "",
  };
}

const inputBase =
  "rounded-lg border border-gray-200 bg-white px-3 py-2 text-base text-gray-800 sm:text-theme-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-400/30 dark:border-gray-700 dark:bg-gray-800 dark:text-white/90 aria-invalid:border-error-400";
const labelBase =
  "mb-1 block text-theme-xs font-medium text-gray-700 dark:text-gray-300";
const errorText = "mt-1 text-theme-xs text-error-500";

// ---------------------------------------------------------------------------
// DayKebabMenu — menu de ações do dia (acessível, sem dependência externa)
// ---------------------------------------------------------------------------

function DayKebabMenu({
  onDuplicate,
  onRemove,
}: {
  onDuplicate: () => void;
  onRemove: () => void;
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const handle = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [open]);

  const handleItemKeyDown = (e: React.KeyboardEvent, action: () => void) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      action();
      setOpen(false);
    }
    if (e.key === "Escape") {
      setOpen(false);
      triggerRef.current?.focus();
    }
  };

  return (
    <div ref={menuRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label="Ações do dia"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex size-11 shrink-0 items-center justify-center rounded-md text-gray-400 hover:bg-gray-100 hover:text-gray-700 focus-visible:outline-2 focus-visible:outline-brand-500 dark:hover:bg-white/[0.06] dark:hover:text-gray-300"
      >
        <svg
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="currentColor"
        >
          <circle cx="8" cy="3" r="1.25" />
          <circle cx="8" cy="8" r="1.25" />
          <circle cx="8" cy="13" r="1.25" />
        </svg>
      </button>
      {open && (
        <div
          role="menu"
          aria-label="Ações do dia"
          className="absolute right-0 top-10 z-20 min-w-[160px] rounded-lg border border-gray-200 bg-white py-1 shadow-md dark:border-gray-800 dark:bg-gray-900"
        >
          <button
            role="menuitem"
            type="button"
            tabIndex={0}
            onKeyDown={(e) => handleItemKeyDown(e, onDuplicate)}
            onClick={() => {
              onDuplicate();
              setOpen(false);
            }}
            className="flex w-full items-center gap-2 px-4 py-2 text-theme-sm text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-white/[0.04] focus-visible:outline-2 focus-visible:outline-brand-500"
          >
            Duplicar dia
          </button>
          <button
            role="menuitem"
            type="button"
            tabIndex={0}
            onKeyDown={(e) => handleItemKeyDown(e, onRemove)}
            onClick={() => {
              onRemove();
              setOpen(false);
            }}
            className="flex w-full items-center gap-2 px-4 py-2 text-theme-sm text-error-600 hover:bg-error-50 dark:text-error-400 dark:hover:bg-error-500/10 focus-visible:outline-2 focus-visible:outline-brand-500"
          >
            Remover dia
          </button>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// ExerciseRow — uma linha de exercício dentro do dia
// ---------------------------------------------------------------------------

interface ExerciseRowProps {
  dayIndex: number;
  exIndex: number;
  supersetOptions: Array<{ id: string; label: string }>;
  onRemove: () => void;
}

function ExerciseRow({
  dayIndex,
  exIndex,
  supersetOptions,
  onRemove,
}: ExerciseRowProps) {
  const { register, control, formState } = useFormContext<FormValues>();
  const rowErrors = formState.errors.days?.[dayIndex]?.exercises?.[exIndex];
  const base = `days.${dayIndex}.exercises.${exIndex}` as const;

  return (
    <li className="rounded-lg border border-gray-100 p-3 dark:border-gray-800">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-[2fr_1fr_1fr_1fr_1fr_1fr_auto] sm:items-end">
        <div className="col-span-2 sm:col-span-1">
          <label className={labelBase} htmlFor={`${base}.exerciseId`}>
            Exercício
          </label>
          <Controller
            control={control}
            name={`${base}.exerciseId`}
            render={({ field }) => (
              <ExercisePicker
                triggerId={`${base}.exerciseId`}
                value={field.value}
                onChange={field.onChange}
                invalid={!!rowErrors?.exerciseId}
              />
            )}
          />
          {rowErrors?.exerciseId && (
            <p role="alert" className={errorText}>
              {rowErrors.exerciseId.message}
            </p>
          )}
        </div>

        <div>
          <label className={labelBase} htmlFor={`${base}.targetSets`}>
            Séries
          </label>
          <input
            id={`${base}.targetSets`}
            type="number"
            min={1}
            {...register(`${base}.targetSets`, { valueAsNumber: true })}
            aria-invalid={!!rowErrors?.targetSets}
            className={`${inputBase} w-full text-center`}
          />
        </div>

        <div>
          <label className={labelBase} htmlFor={`${base}.repRangeMin`}>
            Reps mín.
          </label>
          <input
            id={`${base}.repRangeMin`}
            type="number"
            min={1}
            {...register(`${base}.repRangeMin`, { valueAsNumber: true })}
            aria-invalid={!!rowErrors?.repRangeMin}
            className={`${inputBase} w-full text-center`}
          />
        </div>

        <div>
          <label className={labelBase} htmlFor={`${base}.repRangeMax`}>
            Reps máx.
          </label>
          <input
            id={`${base}.repRangeMax`}
            type="number"
            min={1}
            {...register(`${base}.repRangeMax`, { valueAsNumber: true })}
            aria-invalid={!!rowErrors?.repRangeMax}
            className={`${inputBase} w-full text-center`}
          />
          {rowErrors?.repRangeMax && (
            <p role="alert" className={errorText}>
              {rowErrors.repRangeMax.message}
            </p>
          )}
        </div>

        <div>
          <label className={labelBase} htmlFor={`${base}.restSeconds`}>
            Descanso (s)
          </label>
          <input
            id={`${base}.restSeconds`}
            type="number"
            min={0}
            step={5}
            {...register(`${base}.restSeconds`, { valueAsNumber: true })}
            aria-invalid={!!rowErrors?.restSeconds}
            className={`${inputBase} w-full text-center`}
          />
        </div>

        <div>
          <label className={labelBase} htmlFor={`${base}.targetRir`}>
            RIR
          </label>
          <input
            id={`${base}.targetRir`}
            type="number"
            min={0}
            max={10}
            {...register(`${base}.targetRir`, { valueAsNumber: true })}
            aria-invalid={!!rowErrors?.targetRir}
            className={`${inputBase} w-full text-center`}
          />
        </div>

        <div className="col-span-2 flex justify-end sm:col-span-1">
          <button
            type="button"
            onClick={onRemove}
            aria-label="Remover exercício"
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-md px-2 text-gray-400 hover:text-error-500 focus-visible:outline-2 focus-visible:outline-brand-500 sm:size-11 sm:px-0"
          >
            <svg
              aria-hidden="true"
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <line x1="2" y1="2" x2="12" y2="12" />
              <line x1="12" y1="2" x2="2" y2="12" />
            </svg>
            <span
              aria-hidden="true"
              className="text-theme-xs font-medium sm:hidden"
            >
              Remover exercício
            </span>
          </button>
        </div>
      </div>

      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div>
          <label className={labelBase} htmlFor={`${base}.isSupersetWith`}>
            Superset com{" "}
            <span className="font-normal text-gray-400">(opcional)</span>
          </label>
          <select
            id={`${base}.isSupersetWith`}
            {...register(`${base}.isSupersetWith`)}
            disabled={supersetOptions.length === 0}
            className={`${inputBase} w-full`}
          >
            <option value="">Nenhum</option>
            {supersetOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelBase} htmlFor={`${base}.coachNote`}>
            Nota do coach{" "}
            <span className="font-normal text-gray-400">(opcional)</span>
          </label>
          <input
            id={`${base}.coachNote`}
            type="text"
            maxLength={200}
            placeholder="Ex.: cadência 2-0-2"
            {...register(`${base}.coachNote`)}
            className={`${inputBase} w-full`}
          />
        </div>
      </div>
    </li>
  );
}

// ---------------------------------------------------------------------------
// DayCard — cartão de dia de treino
// ---------------------------------------------------------------------------

interface DayCardProps {
  dayIndex: number;
  onDuplicate: () => void;
  onRemove: () => void;
}

function DayCard({ dayIndex, onDuplicate, onRemove }: DayCardProps) {
  const { control, register, formState } = useFormContext<FormValues>();
  const exercisesArray = useFieldArray({
    control,
    name: `days.${dayIndex}.exercises`,
  });
  const watchedExercises =
    useWatch({ control, name: `days.${dayIndex}.exercises` }) ?? [];
  const watchedTargetDays =
    useWatch({ control, name: `days.${dayIndex}.targetDaysOfWeek` }) ?? [];
  const dayErrors = formState.errors.days?.[dayIndex];
  const exerciseNames = useExerciseNames(
    watchedExercises.filter((ex) => ex.savedId).map((ex) => ex.exerciseId),
  );

  function addExercise() {
    exercisesArray.append(makeExercise(""));
  }

  function supersetOptionsFor(exIndex: number) {
    return watchedExercises
      .map((ex, i) => ({ ex, i }))
      .filter(({ ex, i }) => i !== exIndex && ex.savedId)
      .map(({ ex, i }) => {
        const name = exerciseNames.get(ex.exerciseId) ?? `Exercício ${i + 1}`;
        return { id: ex.savedId as string, label: name };
      });
  }

  return (
    <section
      aria-label={`Dia de treino ${dayIndex + 1}`}
      className="rounded-lg border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]"
    >
      <div className="flex items-center gap-3 border-b border-gray-100 px-5 py-3 dark:border-gray-800">
        <div className="w-16 shrink-0">
          <label className="sr-only" htmlFor={`days.${dayIndex}.slotLabel`}>
            Rótulo do dia
          </label>
          <input
            id={`days.${dayIndex}.slotLabel`}
            {...register(`days.${dayIndex}.slotLabel`)}
            aria-invalid={!!dayErrors?.slotLabel}
            maxLength={4}
            className={`${inputBase} w-full text-center font-bold uppercase`}
          />
        </div>
        <div className="flex-1">
          <label className="sr-only" htmlFor={`days.${dayIndex}.name`}>
            Nome do dia
          </label>
          <input
            id={`days.${dayIndex}.name`}
            {...register(`days.${dayIndex}.name`)}
            aria-invalid={!!dayErrors?.name}
            placeholder="Ex.: Peito e tríceps"
            className={`${inputBase} w-full font-semibold`}
          />
          {dayErrors?.name && (
            <p role="alert" className={errorText}>
              {dayErrors.name.message}
            </p>
          )}
        </div>
        <DayKebabMenu onDuplicate={onDuplicate} onRemove={onRemove} />
      </div>

      <div className="border-b border-gray-100 px-5 py-3 dark:border-gray-800">
        <Controller
          control={control}
          name={`days.${dayIndex}.targetDaysOfWeek`}
          render={({ field }) => (
            <div
              role="group"
              aria-label="Dias da semana recorrentes"
              className="flex flex-wrap gap-1.5"
            >
              {WEEKDAYS.map((wd) => {
                const active = watchedTargetDays.includes(wd);
                return (
                  <button
                    key={wd}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      field.onChange(
                        active
                          ? field.value.filter((v) => v !== wd)
                          : [...field.value, wd].sort((a, b) => a - b),
                      )
                    }
                    className={`rounded-full px-3 py-1 text-theme-xs font-medium focus-visible:outline-2 focus-visible:outline-brand-500 ${
                      active
                        ? "bg-brand-500 text-white"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                    }`}
                  >
                    {WEEKDAY_LABEL[wd]}
                  </button>
                );
              })}
            </div>
          )}
        />
      </div>

      <div className="px-5 py-4">
        {exercisesArray.fields.length > 0 ? (
          <ul className="space-y-2" aria-label="Exercícios do dia">
            {exercisesArray.fields.map((field, exIndex) => (
              <ExerciseRow
                key={field.id}
                dayIndex={dayIndex}
                exIndex={exIndex}
                supersetOptions={supersetOptionsFor(exIndex)}
                onRemove={() => exercisesArray.remove(exIndex)}
              />
            ))}
          </ul>
        ) : (
          <p className="py-4 text-center text-theme-sm text-gray-400 dark:text-gray-500">
            Nenhum exercício neste dia
          </p>
        )}
        <button
          type="button"
          onClick={addExercise}
          className="mt-3 rounded-lg border border-dashed border-gray-300 px-3 py-2 text-theme-sm font-medium text-brand-500 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:hover:bg-white/[0.03] focus-visible:outline-2 focus-visible:outline-brand-500"
        >
          + Adicionar exercício
        </button>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// PlanBuilder — componente principal
// ---------------------------------------------------------------------------

export function PlanBuilder() {
  const router = useRouter();
  const qc = useQueryClient();
  const id = useSearchParams().get("id");
  const toast = useToast();

  const {
    data: existing,
    isLoading: isLoadingExisting,
    isError: isExistingError,
  } = useQuery({
    queryKey: ["coach", "plan-templates", id],
    queryFn: () => getPlanTemplate(id as string),
    enabled: !!id,
  });

  const form = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      name: "Nova ficha",
      weeks: 8,
      targetLevel: "intermediate",
      targetGoal: "hypertrophy",
      description: "",
      days: [makeDay(0)],
    },
  });
  const {
    control,
    register,
    handleSubmit,
    reset,
    getValues,
    formState: { errors },
  } = form;
  const daysArray = useFieldArray({ control, name: "days" });

  useEffect(() => {
    if (existing) {
      reset({
        name: existing.name,
        weeks: existing.weeks,
        targetLevel: existing.targetLevel,
        targetGoal: existing.targetGoal,
        description: existing.description ?? "",
        days: existing.days.map((d) => ({
          slotLabel: d.slotLabel,
          name: d.name,
          targetDaysOfWeek: d.targetDaysOfWeek,
          exercises: d.exercises.map((e) => ({
            savedId: e.id,
            exerciseId: e.exerciseId,
            targetSets: e.targetSets,
            repRangeMin: e.repRangeMin,
            repRangeMax: e.repRangeMax,
            restSeconds: e.restSeconds,
            targetRir: e.targetRir,
            isSupersetWith: e.isSupersetWith,
            coachNote: e.coachNote ?? "",
          })),
        })),
      });
    }
  }, [existing, reset]);

  const save = useMutation({
    mutationFn: (input: PlanTemplateInput) =>
      id ? updatePlanTemplate(id, input) : createPlanTemplate(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["coach", "plan-templates"] });
      toast.success(id ? "Ficha atualizada." : "Ficha criada.");
      router.push("/plans");
    },
  });

  const onSubmit = (values: FormValues) => {
    const input: PlanTemplateInput = {
      name: values.name,
      weeks: values.weeks,
      targetLevel: values.targetLevel,
      targetGoal: values.targetGoal,
      description: values.description.trim() || null,
      days: values.days.map((day, dayIdx) => ({
        slotLabel: day.slotLabel,
        slotIndex: dayIdx,
        name: day.name,
        targetDaysOfWeek: day.targetDaysOfWeek,
        exercises: day.exercises.map((ex, exIdx) => ({
          exerciseId: ex.exerciseId,
          order: exIdx,
          targetSets: ex.targetSets,
          repRangeMin: ex.repRangeMin,
          repRangeMax: ex.repRangeMax,
          restSeconds: ex.restSeconds,
          targetRir: ex.targetRir,
          isSupersetWith: ex.isSupersetWith || null,
          coachNote: ex.coachNote.trim() || null,
        })),
      })),
    };
    save.mutate(input);
  };

  function addDay() {
    daysArray.append(makeDay(daysArray.fields.length));
  }

  function duplicateDay(index: number) {
    const source = getValues(`days.${index}`);
    daysArray.insert(index + 1, {
      slotLabel: letterFor(daysArray.fields.length),
      name: `${source.name} (cópia)`,
      targetDaysOfWeek: [...source.targetDaysOfWeek],
      exercises: source.exercises.map((ex) => ({ ...ex, savedId: undefined })),
    });
  }

  const totalExercises = daysArray.fields.reduce(
    (n, _f, i) => n + getValues(`days.${i}.exercises`).length,
    0,
  );

  if (id && isLoadingExisting) {
    return (
      <p role="status" className="text-theme-sm text-gray-400">
        Carregando ficha…
      </p>
    );
  }
  if (id && isExistingError) {
    return <InlineError>Não foi possível carregar esta ficha.</InlineError>;
  }

  return (
    <FormProvider {...form}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <header className="sticky top-0 z-10 -mx-4 border-b border-gray-100 bg-white/95 px-4 py-4 backdrop-blur-sm dark:border-gray-800 dark:bg-gray-900/95 sm:-mx-6 sm:px-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1 space-y-3">
              <div className="max-w-sm">
                <label htmlFor="plan-name" className={labelBase}>
                  Nome da ficha
                </label>
                <input
                  id="plan-name"
                  {...register("name")}
                  aria-invalid={!!errors.name}
                  className={`${inputBase} w-full text-theme-lg font-semibold`}
                />
                {errors.name && (
                  <p role="alert" className={errorText}>
                    {errors.name.message}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-end gap-3">
                <div>
                  <label htmlFor="plan-goal" className={labelBase}>
                    Objetivo
                  </label>
                  <select
                    id="plan-goal"
                    {...register("targetGoal")}
                    className={inputBase}
                  >
                    {Object.entries(GOAL_LABEL).map(([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="plan-level" className={labelBase}>
                    Nível
                  </label>
                  <select
                    id="plan-level"
                    {...register("targetLevel")}
                    className={inputBase}
                  >
                    {Object.entries(LEVEL_LABEL).map(([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="plan-weeks" className={labelBase}>
                    Semanas
                  </label>
                  <input
                    id="plan-weeks"
                    type="number"
                    min={1}
                    max={52}
                    {...register("weeks", { valueAsNumber: true })}
                    aria-invalid={!!errors.weeks}
                    className={`${inputBase} w-20 text-center`}
                  />
                  {errors.weeks && (
                    <p role="alert" className={errorText}>
                      {errors.weeks.message}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col items-end gap-2">
              <button
                type="submit"
                disabled={save.isPending}
                className="rounded-lg bg-brand-500 px-4 py-2.5 text-theme-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-brand-500"
              >
                {save.isPending ? "Salvando…" : "Salvar ficha"}
              </button>
              <p
                aria-live="polite"
                className="text-theme-xs text-gray-400 tabular-nums whitespace-nowrap"
              >
                {daysArray.fields.length}{" "}
                {daysArray.fields.length === 1 ? "dia" : "dias"} ·{" "}
                {totalExercises}{" "}
                {totalExercises === 1 ? "exercício" : "exercícios"}
              </p>
            </div>
          </div>

          <div className="mt-3 max-w-2xl">
            <label htmlFor="plan-description" className={labelBase}>
              Descrição{" "}
              <span className="font-normal text-gray-400">(opcional)</span>
            </label>
            <textarea
              id="plan-description"
              {...register("description")}
              rows={2}
              maxLength={500}
              placeholder="Contexto para o aluno ou para outros coaches…"
              className={`${inputBase} w-full resize-none`}
            />
          </div>
        </header>

        {save.isError && (
          <InlineError>Não foi possível salvar. Tente novamente.</InlineError>
        )}

        {daysArray.fields.length === 0 ? (
          <div className="flex justify-center">
            <div className="flex flex-col items-center gap-4 rounded-lg border border-dashed border-gray-300 px-8 py-12 dark:border-gray-700">
              <p className="text-theme-sm text-gray-500 dark:text-gray-400">
                Nenhum dia de treino adicionado
              </p>
              <button
                type="button"
                onClick={addDay}
                className="rounded-lg bg-brand-500 px-5 py-2.5 text-theme-sm font-medium text-white hover:bg-brand-600 focus-visible:outline-2 focus-visible:outline-brand-500"
              >
                + Adicionar dia de treino
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-4">
              {daysArray.fields.map((field, dayIndex) => (
                <DayCard
                  key={field.id}
                  dayIndex={dayIndex}
                  onDuplicate={() => duplicateDay(dayIndex)}
                  onRemove={() => daysArray.remove(dayIndex)}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={addDay}
              className="w-full rounded-lg border border-dashed border-gray-300 py-4 text-theme-sm font-medium text-brand-500 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-white/[0.02] focus-visible:outline-2 focus-visible:outline-brand-500"
            >
              + Adicionar dia de treino
            </button>
          </>
        )}
      </form>
    </FormProvider>
  );
}
