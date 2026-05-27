"use client";

import { useEffect, useState } from "react";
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

const CATALOG = ["Supino reto", "Agachamento livre", "Levantamento terra", "Remada curvada", "Desenvolvimento militar", "Rosca direta", "Leg press 45°", "Puxada alta"];
let seq = 0;
const uid = () => `id_${Date.now()}_${++seq}`;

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
  const [days, setDays] = useState<PlanDay[]>([{ id: uid(), label: "A", exercises: [] }]);
  const [seeded, setSeeded] = useState(false);

  useEffect(() => {
    if (existing && !seeded) {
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
  const removeDay = (dayId: string) => setDays((d) => d.filter((x) => x.id !== dayId));
  const addExercise = (dayId: string) =>
    setDays((d) =>
      d.map((day) =>
        day.id === dayId
          ? { ...day, exercises: [...day.exercises, { id: uid(), name: CATALOG[0], sets: 3, repsMin: 8, repsMax: 12 }] }
          : day,
      ),
    );
  const updateExercise = (dayId: string, exId: string, patch: Partial<{ name: string; sets: number; repsMin: number; repsMax: number }>) =>
    setDays((d) =>
      d.map((day) =>
        day.id === dayId ? { ...day, exercises: day.exercises.map((e) => (e.id === exId ? { ...e, ...patch } : e)) } : day,
      ),
    );
  const removeExercise = (dayId: string, exId: string) =>
    setDays((d) => d.map((day) => (day.id === dayId ? { ...day, exercises: day.exercises.filter((e) => e.id !== exId) } : day)));

  const totalExercises = days.reduce((n, d) => n + d.exercises.length, 0);
  const onSave = () => save.mutate({ name, weeks, level, goal, days });

  const ctrl = "rounded-lg border border-gray-200 bg-white px-3 py-2 text-theme-sm text-gray-800 dark:border-gray-800 dark:bg-gray-900 dark:text-white/90";

  if (id && isLoading && !seeded) {
    return <p role="status" className="text-theme-sm text-gray-400">Carregando treino…</p>;
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex-1 space-y-3">
          <div>
            <label htmlFor="plan-name" className="sr-only">Nome do treino</label>
            <input id="plan-name" value={name} onChange={(e) => setName(e.target.value)} className={`w-full max-w-md text-title-sm font-semibold ${ctrl}`} />
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="text-theme-xs text-gray-500">Objetivo
              <select aria-label="Objetivo" value={goal} onChange={(e) => setGoal(e.target.value as Goal)} className={`ml-1 ${ctrl}`}>
                {Object.entries(GOAL_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
            <label className="text-theme-xs text-gray-500">Nível
              <select aria-label="Nível" value={level} onChange={(e) => setLevel(e.target.value as Level)} className={`ml-1 ${ctrl}`}>
                {Object.entries(LEVEL_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
            <label className="text-theme-xs text-gray-500">Semanas
              <input type="number" min={1} max={16} value={weeks} onChange={(e) => setWeeks(Number(e.target.value))} className={`ml-1 w-16 ${ctrl}`} />
            </label>
          </div>
          <p className="text-theme-sm text-gray-500 dark:text-gray-400">{days.length} dias · {totalExercises} exercícios</p>
        </div>
        <button type="button" onClick={onSave} disabled={save.isPending} className="rounded-lg bg-brand-500 px-4 py-2.5 text-theme-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60">
          {save.isPending ? "Salvando…" : "Salvar template"}
        </button>
      </header>

      {save.isError ? (
        <p role="alert" className="rounded-lg bg-error-50 px-4 py-2 text-theme-sm text-error-600 dark:bg-error-500/10 dark:text-error-400">
          Não foi possível salvar. Tente de novo.
        </p>
      ) : null}

      <div className="space-y-4">
        {days.map((day) => (
          <section key={day.id} className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-theme-sm font-semibold text-gray-800 dark:text-white/90">
                <span className="flex size-7 items-center justify-center rounded-lg bg-brand-500 text-theme-sm font-bold text-white">{day.label}</span>
                Treino {day.label}
              </h2>
              <button type="button" onClick={() => removeDay(day.id)} className="text-theme-xs font-medium text-error-500 hover:underline">Remover dia</button>
            </div>

            <ul className="mt-4 space-y-2">
              {day.exercises.map((ex) => (
                <li key={ex.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-gray-100 p-2 dark:border-gray-800">
                  <select aria-label="Exercício" value={ex.name} onChange={(e) => updateExercise(day.id, ex.id, { name: e.target.value })} className={`flex-1 ${ctrl}`}>
                    {CATALOG.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <label className="text-theme-xs text-gray-500">Séries
                    <input type="number" min={1} value={ex.sets} onChange={(e) => updateExercise(day.id, ex.id, { sets: Number(e.target.value) })} className="ml-1 w-14 rounded border border-gray-200 px-2 py-1 dark:border-gray-800 dark:bg-gray-900" />
                  </label>
                  <label className="text-theme-xs text-gray-500">Reps
                    <input type="number" min={1} value={ex.repsMin} onChange={(e) => updateExercise(day.id, ex.id, { repsMin: Number(e.target.value) })} className="mx-1 w-14 rounded border border-gray-200 px-2 py-1 dark:border-gray-800 dark:bg-gray-900" />–
                    <input type="number" min={1} value={ex.repsMax} onChange={(e) => updateExercise(day.id, ex.id, { repsMax: Number(e.target.value) })} className="ml-1 w-14 rounded border border-gray-200 px-2 py-1 dark:border-gray-800 dark:bg-gray-900" />
                  </label>
                  <button type="button" onClick={() => removeExercise(day.id, ex.id)} aria-label="Remover exercício" className="ml-auto rounded p-1 text-error-500 hover:bg-error-50">✕</button>
                </li>
              ))}
              {day.exercises.length === 0 ? <li className="text-theme-sm text-gray-400">Nenhum exercício ainda.</li> : null}
            </ul>

            <button type="button" onClick={() => addExercise(day.id)} className="mt-3 rounded-lg border border-dashed border-gray-300 px-3 py-2 text-theme-sm font-medium text-brand-500 hover:bg-gray-50 dark:border-gray-700">
              + Adicionar exercício
            </button>
          </section>
        ))}
      </div>

      <button type="button" onClick={addDay} className="w-full rounded-2xl border border-dashed border-gray-300 py-4 text-theme-sm font-medium text-brand-500 hover:bg-gray-50 dark:border-gray-700">
        + Adicionar dia (slot ABCD)
      </button>
    </div>
  );
}
