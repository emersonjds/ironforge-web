"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createPlanTemplate,
  getPlanTemplate,
  updatePlanTemplate,
} from "@/shared/lib/api/plans";
import {
  GOAL_LABEL,
  LEVEL_LABEL,
  type PlanDay,
  type PlanGoalSchema,
  type PlanLevelSchema,
  type PlanTemplateInput,
} from "@/entities/plan";
import type { z } from "zod";

type Goal = z.infer<typeof PlanGoalSchema>;
type Level = z.infer<typeof PlanLevelSchema>;

const CATALOG = [
  "Supino reto",
  "Agachamento livre",
  "Levantamento terra",
  "Remada curvada",
  "Desenvolvimento militar",
  "Rosca direta",
  "Leg press 45°",
  "Puxada alta",
];
let seq = 0;
const uid = () => `id_${Date.now()}_${++seq}`;

// ---------------------------------------------------------------------------
// DayKebabMenu — menu de ações do dia (acessível, sem dependência externa)
// ---------------------------------------------------------------------------

interface DayKebabMenuProps {
  onDuplicate: () => void;
  onRemove: () => void;
}

function DayKebabMenu({ onDuplicate, onRemove }: DayKebabMenuProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // Fecha ao clicar fora
  useEffect(() => {
    if (!open) return;
    const handle = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [open]);

  // Fecha com Esc e devolve foco ao trigger
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      setOpen(false);
      triggerRef.current?.focus();
    }
  };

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
    <div ref={menuRef} className="relative" onKeyDown={handleKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        aria-label="Ações do dia"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex size-8 items-center justify-center rounded-md text-gray-400 hover:bg-gray-100 hover:text-gray-700 focus-visible:outline-2 focus-visible:outline-brand-500 dark:hover:bg-white/[0.06] dark:hover:text-gray-300"
      >
        {/* kebab: três pontos verticais */}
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
            onClick={() => { onDuplicate(); setOpen(false); }}
            className="flex w-full items-center gap-2 px-4 py-2 text-theme-sm text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-white/[0.04] focus-visible:outline-2 focus-visible:outline-brand-500"
          >
            Duplicar dia
          </button>
          <button
            role="menuitem"
            type="button"
            tabIndex={0}
            onKeyDown={(e) => handleItemKeyDown(e, onRemove)}
            onClick={() => { onRemove(); setOpen(false); }}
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
// ExerciseRow — linha de exercício num grid alinhado
// ---------------------------------------------------------------------------

interface ExerciseRowProps {
  dayId: string;
  exercise: PlanDay["exercises"][number];
  onUpdate: (
    dayId: string,
    exId: string,
    patch: Partial<{ name: string; sets: number; repsMin: number; repsMax: number }>
  ) => void;
  onRemove: (dayId: string, exId: string) => void;
}

const inputBase =
  "rounded border border-gray-200 bg-white px-2 py-1.5 text-theme-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 focus-visible:outline-2 focus-visible:outline-brand-500";
const selectBase =
  "rounded border border-gray-200 bg-white px-2 py-1.5 text-theme-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 focus-visible:outline-2 focus-visible:outline-brand-500 w-full";

function ExerciseRow({ dayId, exercise, onUpdate, onRemove }: ExerciseRowProps) {
  return (
    <>
      {/* Desktop: grid de 4 colunas (≥640px) */}
      <li className="hidden sm:grid sm:grid-cols-[1fr_64px_120px_40px] sm:items-center sm:gap-2">
        <select
          aria-label="Exercício"
          value={exercise.name}
          onChange={(e) => onUpdate(dayId, exercise.id, { name: e.target.value })}
          className={selectBase}
        >
          {CATALOG.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        {/* Séries */}
        <input
          type="number"
          min={1}
          aria-label="Séries"
          value={exercise.sets}
          onChange={(e) => onUpdate(dayId, exercise.id, { sets: Number(e.target.value) })}
          className={`${inputBase} w-full text-center`}
        />

        {/* Reps min–max */}
        <div className="flex items-center gap-1">
          <input
            type="number"
            min={1}
            aria-label="Repetições mínimas"
            value={exercise.repsMin}
            onChange={(e) => onUpdate(dayId, exercise.id, { repsMin: Number(e.target.value) })}
            className={`${inputBase} w-full text-center`}
          />
          <span className="text-gray-400" aria-hidden="true">–</span>
          <input
            type="number"
            min={1}
            aria-label="Repetições máximas"
            value={exercise.repsMax}
            onChange={(e) => onUpdate(dayId, exercise.id, { repsMax: Number(e.target.value) })}
            className={`${inputBase} w-full text-center`}
          />
        </div>

        {/* Remover */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => onRemove(dayId, exercise.id)}
            aria-label={`Remover ${exercise.name}`}
            className="flex size-8 items-center justify-center rounded-md text-gray-400 hover:text-error-500 focus-visible:outline-2 focus-visible:outline-brand-500"
          >
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="2" y1="2" x2="12" y2="12" />
              <line x1="12" y1="2" x2="2" y2="12" />
            </svg>
          </button>
        </div>
      </li>

      {/* Mobile: card empilhado (<640px) */}
      <li className="sm:hidden rounded-lg border border-gray-100 p-3 dark:border-gray-800">
        <select
          aria-label="Exercício"
          value={exercise.name}
          onChange={(e) => onUpdate(dayId, exercise.id, { name: e.target.value })}
          className={`${selectBase} mb-2`}
        >
          {CATALOG.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <div className="grid grid-cols-3 items-center gap-2">
          <div className="flex flex-col gap-0.5">
            <span className="text-theme-xs text-gray-400 uppercase tracking-wide">Séries</span>
            <input
              type="number"
              min={1}
              aria-label="Séries"
              value={exercise.sets}
              onChange={(e) => onUpdate(dayId, exercise.id, { sets: Number(e.target.value) })}
              className={`${inputBase} text-center`}
            />
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-theme-xs text-gray-400 uppercase tracking-wide">Reps</span>
            <div className="flex items-center gap-1">
              <input
                type="number"
                min={1}
                aria-label="Repetições mínimas"
                value={exercise.repsMin}
                onChange={(e) => onUpdate(dayId, exercise.id, { repsMin: Number(e.target.value) })}
                className={`${inputBase} w-full text-center`}
              />
              <span className="text-gray-400 text-theme-xs" aria-hidden="true">–</span>
              <input
                type="number"
                min={1}
                aria-label="Repetições máximas"
                value={exercise.repsMax}
                onChange={(e) => onUpdate(dayId, exercise.id, { repsMax: Number(e.target.value) })}
                className={`${inputBase} w-full text-center`}
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => onRemove(dayId, exercise.id)}
              aria-label={`Remover ${exercise.name}`}
              className="flex size-8 items-center justify-center rounded-md text-gray-400 hover:text-error-500 focus-visible:outline-2 focus-visible:outline-brand-500"
            >
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="2" y1="2" x2="12" y2="12" />
                <line x1="12" y1="2" x2="2" y2="12" />
              </svg>
            </button>
          </div>
        </div>
      </li>
    </>
  );
}

// ---------------------------------------------------------------------------
// DayCard — cartão de dia de treino
// ---------------------------------------------------------------------------

interface DayCardProps {
  day: PlanDay;
  onDuplicate: (dayId: string) => void;
  onRemove: (dayId: string) => void;
  onAddExercise: (dayId: string) => void;
  onUpdateExercise: (
    dayId: string,
    exId: string,
    patch: Partial<{ name: string; sets: number; repsMin: number; repsMax: number }>
  ) => void;
  onRemoveExercise: (dayId: string, exId: string) => void;
}

function DayCard({
  day,
  onDuplicate,
  onRemove,
  onAddExercise,
  onUpdateExercise,
  onRemoveExercise,
}: DayCardProps) {
  const hasExercises = day.exercises.length > 0;

  return (
    <section
      aria-label={`Treino ${day.label}`}
      className="rounded-lg border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]"
    >
      {/* Header band */}
      <div className="flex items-center justify-between border-b border-gray-100 px-5 py-3 dark:border-gray-800">
        <h2 className="flex items-center gap-3 text-theme-sm font-semibold text-gray-800 dark:text-white/90">
          {/* Badge quadrado */}
          <span
            aria-hidden="true"
            className="flex size-8 items-center justify-center rounded-md bg-brand-500 text-theme-sm font-bold text-white"
          >
            {day.label}
          </span>
          Treino {day.label}
          {/* TODO: editable day name (requer mudança de schema — PlanDay.label vira campo livre) */}
        </h2>

        <DayKebabMenu
          onDuplicate={() => onDuplicate(day.id)}
          onRemove={() => onRemove(day.id)}
        />
      </div>

      {/* Body */}
      <div className="px-5 py-4">
        {hasExercises ? (
          <>
            {/* Cabeçalho das colunas — só desktop */}
            <div
              aria-hidden="true"
              className="hidden sm:grid sm:grid-cols-[1fr_64px_120px_40px] sm:gap-2 sm:mb-2"
            >
              <span className="text-theme-xs font-medium uppercase tracking-wide text-gray-400">
                Exercício
              </span>
              <span className="text-center text-theme-xs font-medium uppercase tracking-wide text-gray-400">
                Séries
              </span>
              <span className="text-center text-theme-xs font-medium uppercase tracking-wide text-gray-400">
                Repetições
              </span>
              {/* espaço do botão remover */}
              <span />
            </div>

            <ul className="space-y-2" aria-label="Exercícios">
              {day.exercises.map((ex) => (
                <ExerciseRow
                  key={ex.id}
                  dayId={day.id}
                  exercise={ex}
                  onUpdate={onUpdateExercise}
                  onRemove={onRemoveExercise}
                />
              ))}
              {/* TODO: drag-to-reorder (requer @dnd-kit ou similar) */}
            </ul>

            <button
              type="button"
              onClick={() => onAddExercise(day.id)}
              className="mt-3 rounded-lg border border-dashed border-gray-300 px-3 py-2 text-theme-sm font-medium text-brand-500 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-white/[0.03] focus-visible:outline-2 focus-visible:outline-brand-500"
            >
              + Adicionar exercício
            </button>
          </>
        ) : (
          /* Empty state por dia */
          <div className="flex flex-col items-center gap-3 py-8">
            <svg
              aria-hidden="true"
              width="32"
              height="32"
              viewBox="0 0 32 32"
              fill="none"
              className="text-gray-300 dark:text-gray-700"
            >
              <rect x="4" y="4" width="24" height="24" rx="4" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 3" />
              <line x1="16" y1="10" x2="16" y2="22" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="10" y1="16" x2="22" y2="16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <p className="text-theme-sm text-gray-400 dark:text-gray-500">
              Nenhum exercício neste dia
            </p>
            <button
              type="button"
              onClick={() => onAddExercise(day.id)}
              className="rounded-lg bg-brand-500 px-4 py-2 text-theme-sm font-medium text-white hover:bg-brand-600 focus-visible:outline-2 focus-visible:outline-brand-500"
            >
              + Adicionar exercício
            </button>
          </div>
        )}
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

  const { data: existing, isLoading } = useQuery({
    queryKey: ["coach", "plan-templates", id],
    queryFn: () => getPlanTemplate(id as string),
    enabled: !!id,
  });

  const [name, setName] = useState("Novo treino");
  const [weeks, setWeeks] = useState(8);
  const [level, setLevel] = useState<Level>("intermediate");
  const [goal, setGoal] = useState<Goal>("hypertrophy");
  const [days, setDays] = useState<PlanDay[]>([
    { id: uid(), label: "A", exercises: [] },
  ]);
  const [seeded, setSeeded] = useState(false);

  useEffect(() => {
    if (existing && !seeded) {
      // Semeia o formulário uma vez quando o template carrega (query assíncrona).
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setName(existing.name);
      setWeeks(existing.weeks);
      setLevel(existing.level);
      setGoal(existing.goal);
      setDays(existing.days);
      setSeeded(true);
    }
  }, [existing, seeded]);

  const save = useMutation({
    mutationFn: (input: PlanTemplateInput) =>
      id ? updatePlanTemplate(id, input) : createPlanTemplate(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["coach", "plan-templates"] });
      router.push("/plans");
    },
  });

  const addDay = () => {
    const label = String.fromCharCode(65 + days.length);
    setDays((d) => [...d, { id: uid(), label, exercises: [] }]);
  };

  const removeDay = (dayId: string) =>
    setDays((d) => d.filter((x) => x.id !== dayId));

  // Duplicar: clona exercícios com novos ids, próxima letra disponível
  const duplicateDay = (dayId: string) => {
    setDays((d) => {
      const source = d.find((x) => x.id === dayId);
      if (!source) return d;
      const label = String.fromCharCode(65 + d.length);
      const clone: PlanDay = {
        id: uid(),
        label,
        exercises: source.exercises.map((ex) => ({ ...ex, id: uid() })),
      };
      return [...d, clone];
    });
  };

  const addExercise = (dayId: string) =>
    setDays((d) =>
      d.map((day) =>
        day.id === dayId
          ? {
              ...day,
              exercises: [
                ...day.exercises,
                {
                  id: uid(),
                  name: CATALOG[0],
                  sets: 3,
                  repsMin: 8,
                  repsMax: 12,
                  // TODO: Rest/RIR fields (requer schema change em PlanExerciseSchema)
                },
              ],
            }
          : day
      )
    );

  const updateExercise = (
    dayId: string,
    exId: string,
    patch: Partial<{ name: string; sets: number; repsMin: number; repsMax: number }>
  ) =>
    setDays((d) =>
      d.map((day) =>
        day.id === dayId
          ? {
              ...day,
              exercises: day.exercises.map((e) =>
                e.id === exId ? { ...e, ...patch } : e
              ),
            }
          : day
      )
    );

  const removeExercise = (dayId: string, exId: string) =>
    setDays((d) =>
      d.map((day) =>
        day.id === dayId
          ? { ...day, exercises: day.exercises.filter((e) => e.id !== exId) }
          : day
      )
    );

  const totalExercises = days.reduce((n, d) => n + d.exercises.length, 0);
  const onSave = () => save.mutate({ name, weeks, level, goal, days });

  if (id && isLoading && !seeded) {
    return (
      <p role="status" className="text-theme-sm text-gray-400">
        Carregando treino…
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {/* ------------------------------------------------------------------ */}
      {/* Header sticky — name input + config controls + save + counter       */}
      {/* Nota: o scroll container do AdminLayout é o viewport, então         */}
      {/* sticky top-0 funciona. Se o layout mudar para overflow-y: scroll    */}
      {/* num wrapper interno, remover sticky e reportar.                     */}
      {/* ------------------------------------------------------------------ */}
      <header className="sticky top-0 z-10 -mx-4 bg-white/95 px-4 py-4 backdrop-blur-sm border-b border-gray-100 dark:border-gray-800 dark:bg-gray-900/95 md:-mx-6 md:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Nome */}
          <div className="min-w-0 flex-1">
            <label htmlFor="plan-name" className="sr-only">
              Nome do treino
            </label>
            <input
              id="plan-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full max-w-xs rounded border border-gray-200 bg-transparent px-3 py-1.5 text-theme-xl font-semibold text-gray-900 dark:border-gray-700 dark:text-white/90 focus-visible:outline-2 focus-visible:outline-brand-500"
            />
          </div>

          {/* Controles config — pill strip */}
          <div
            role="group"
            aria-label="Configurações do treino"
            className="inline-flex items-center divide-x divide-gray-200 rounded-lg border border-gray-200 bg-white dark:divide-gray-800 dark:border-gray-800 dark:bg-gray-900"
          >
            <select
              aria-label="Objetivo"
              value={goal}
              onChange={(e) => setGoal(e.target.value as Goal)}
              className="rounded-l-lg border-none bg-transparent px-3 py-2 text-theme-sm text-gray-800 dark:text-white/80 focus-visible:outline-2 focus-visible:outline-brand-500 cursor-pointer"
            >
              {Object.entries(GOAL_LABEL).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>

            <select
              aria-label="Nível"
              value={level}
              onChange={(e) => setLevel(e.target.value as Level)}
              className="border-none bg-transparent px-3 py-2 text-theme-sm text-gray-800 dark:text-white/80 focus-visible:outline-2 focus-visible:outline-brand-500 cursor-pointer"
            >
              {Object.entries(LEVEL_LABEL).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1 px-3 py-2">
              <label htmlFor="plan-weeks" className="text-theme-xs text-gray-400 whitespace-nowrap">
                Sem.
              </label>
              <input
                id="plan-weeks"
                type="number"
                min={1}
                max={16}
                value={weeks}
                onChange={(e) => setWeeks(Number(e.target.value))}
                aria-label="Número de semanas"
                className="w-12 rounded border border-gray-200 bg-transparent px-1.5 py-0.5 text-center text-theme-sm text-gray-800 dark:border-gray-700 dark:text-white/80 focus-visible:outline-2 focus-visible:outline-brand-500"
              />
            </div>
          </div>

          {/* Save + counter */}
          <div className="flex items-center gap-3">
            <p
              aria-live="polite"
              className="text-theme-xs text-gray-400 tabular-nums whitespace-nowrap"
            >
              {days.length} {days.length === 1 ? "dia" : "dias"} · {totalExercises}{" "}
              {totalExercises === 1 ? "exercício" : "exercícios"}
            </p>
            <button
              type="button"
              onClick={onSave}
              disabled={save.isPending}
              className="rounded-lg bg-brand-500 px-4 py-2.5 text-theme-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-brand-500"
            >
              {save.isPending ? "Salvando…" : "Salvar template"}
            </button>
          </div>
        </div>
      </header>

      {/* Erro de save */}
      {save.isError ? (
        <p
          role="alert"
          className="rounded-lg bg-error-50 px-4 py-2 text-theme-sm text-error-600 dark:bg-error-500/10 dark:text-error-400"
        >
          Não foi possível salvar. Tente de novo.
        </p>
      ) : null}

      {/* ------------------------------------------------------------------ */}
      {/* Empty state global (sem dias)                                       */}
      {/* ------------------------------------------------------------------ */}
      {days.length === 0 ? (
        <div className="flex justify-center">
          <div className="flex flex-col items-center gap-4 rounded-lg border border-dashed border-gray-300 px-8 py-12 dark:border-gray-700">
            <svg
              aria-hidden="true"
              width="40"
              height="40"
              viewBox="0 0 40 40"
              fill="none"
              className="text-gray-300 dark:text-gray-700"
            >
              <rect x="4" y="4" width="32" height="32" rx="6" stroke="currentColor" strokeWidth="1.5" strokeDasharray="5 4" />
              <line x1="20" y1="12" x2="20" y2="28" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="12" y1="20" x2="28" y2="20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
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
          {/* Lista de dias */}
          <div className="space-y-4">
            {days.map((day) => (
              <DayCard
                key={day.id}
                day={day}
                onDuplicate={duplicateDay}
                onRemove={removeDay}
                onAddExercise={addExercise}
                onUpdateExercise={updateExercise}
                onRemoveExercise={removeExercise}
              />
            ))}
          </div>

          {/* Botão adicionar dia */}
          <button
            type="button"
            onClick={addDay}
            className="w-full rounded-lg border border-dashed border-gray-300 py-4 text-theme-sm font-medium text-brand-500 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-white/[0.02] focus-visible:outline-2 focus-visible:outline-brand-500"
          >
            + Adicionar dia de treino
          </button>
        </>
      )}
    </div>
  );
}
