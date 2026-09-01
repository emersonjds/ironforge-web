"use client";

import { useId, useState, type FormEvent } from "react";
import type { Athlete, Experience, Goal, UnitSystem } from "@/entities/athlete";
import { InlineError } from "@/shared/ui/inline-error";
import { useToast } from "@/shared/ui/toast";
import { useUpdateAthlete } from "../api/use-update-athlete";

const GOAL_LABEL: Record<Goal, string> = {
  hypertrophy: "Hipertrofia",
  strength: "Força",
  cutting: "Cutting",
  recomp: "Recomp",
};

const LEVEL_LABEL: Record<Experience, string> = {
  beginner: "Iniciante",
  intermediate: "Intermediário",
  advanced: "Avançado",
};

export interface StudentProfileFormState {
  goal: Goal;
  setGoal: (value: Goal) => void;
  experienceLevel: Experience;
  setExperienceLevel: (value: Experience) => void;
  unitSystem: UnitSystem;
  setUnitSystem: (value: UnitSystem) => void;
  bodyweight: string;
  setBodyweight: (value: string) => void;
  restrictions: string;
  setRestrictions: (value: string) => void;
  errorMessage: string | null;
  isPending: boolean;
  handleSubmit: (e: FormEvent) => void;
}

/**
 * Estado do formulário vive fora do painel que o renderiza: precisa
 * sobreviver à troca de abas, então quem chama este hook é o dono da tela,
 * não o componente de aba que monta e desmonta.
 */
export function useStudentProfileForm(athlete: Athlete): StudentProfileFormState {
  const [goal, setGoal] = useState<Goal>(athlete.goal);
  const [experienceLevel, setExperienceLevel] = useState<Experience>(athlete.experienceLevel);
  const [unitSystem, setUnitSystem] = useState<UnitSystem>(athlete.unitSystem);
  const [bodyweight, setBodyweight] = useState(
    athlete.bodyweightKg != null ? String(athlete.bodyweightKg) : "",
  );
  const [restrictions, setRestrictions] = useState(athlete.restrictions.join(", "));
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const toast = useToast();
  const { mutate, isPending } = useUpdateAthlete(athlete.id);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const parsedWeight = bodyweight.trim() === "" ? null : Number(bodyweight);
    setErrorMessage(null);
    mutate(
      {
        goal,
        experienceLevel,
        unitSystem,
        bodyweightKg: parsedWeight,
        restrictions: restrictions
          .split(",")
          .map((r) => r.trim())
          .filter((r) => r !== ""),
      },
      {
        onSuccess: () => toast.success("Alterações salvas."),
        onError: () => setErrorMessage("Não foi possível salvar. Tente novamente."),
      },
    );
  }

  return {
    goal,
    setGoal,
    experienceLevel,
    setExperienceLevel,
    unitSystem,
    setUnitSystem,
    bodyweight,
    setBodyweight,
    restrictions,
    setRestrictions,
    errorMessage,
    isPending,
    handleSubmit,
  };
}

interface StudentProfileFormProps {
  form: StudentProfileFormState;
}

export function StudentProfileForm({ form }: StudentProfileFormProps) {
  const goalId = useId();
  const levelId = useId();
  const unitId = useId();
  const weightId = useId();
  const restrictionsId = useId();

  const {
    goal,
    setGoal,
    experienceLevel,
    setExperienceLevel,
    unitSystem,
    setUnitSystem,
    bodyweight,
    setBodyweight,
    restrictions,
    setRestrictions,
    errorMessage,
    isPending,
    handleSubmit,
  } = form;

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <label htmlFor={goalId} className="block text-theme-xs font-medium text-gray-700 dark:text-gray-300">
          Objetivo
        </label>
        <select
          id={goalId}
          value={goal}
          onChange={(e) => setGoal(e.target.value as Goal)}
          disabled={isPending}
          className="mt-1 block min-h-11 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-base text-gray-800 sm:text-theme-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-white/90"
        >
          {Object.entries(GOAL_LABEL).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor={levelId} className="block text-theme-xs font-medium text-gray-700 dark:text-gray-300">
          Nível de experiência
        </label>
        <select
          id={levelId}
          value={experienceLevel}
          onChange={(e) => setExperienceLevel(e.target.value as Experience)}
          disabled={isPending}
          className="mt-1 block min-h-11 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-base text-gray-800 sm:text-theme-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-white/90"
        >
          {Object.entries(LEVEL_LABEL).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor={unitId} className="block text-theme-xs font-medium text-gray-700 dark:text-gray-300">
          Sistema de unidades
        </label>
        <select
          id={unitId}
          value={unitSystem}
          onChange={(e) => setUnitSystem(e.target.value as UnitSystem)}
          disabled={isPending}
          className="mt-1 block min-h-11 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-base text-gray-800 sm:text-theme-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-white/90"
        >
          <option value="kg">Quilos (kg)</option>
          <option value="lb">Libras (lb)</option>
        </select>
      </div>

      <div>
        <label htmlFor={weightId} className="block text-theme-xs font-medium text-gray-700 dark:text-gray-300">
          Peso corporal (kg)
        </label>
        <input
          id={weightId}
          type="number"
          inputMode="decimal"
          min={0}
          step="0.1"
          value={bodyweight}
          onChange={(e) => setBodyweight(e.target.value)}
          disabled={isPending}
          className="mt-1 block min-h-11 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-base text-gray-800 sm:text-theme-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-white/90"
        />
      </div>

      <div>
        <label
          htmlFor={restrictionsId}
          className="block text-theme-xs font-medium text-gray-700 dark:text-gray-300"
        >
          Restrições (separadas por vírgula)
        </label>
        <input
          id={restrictionsId}
          type="text"
          value={restrictions}
          onChange={(e) => setRestrictions(e.target.value)}
          placeholder="ex.: lesão no ombro, hérnia de disco"
          disabled={isPending}
          className="mt-1 block min-h-11 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-base text-gray-800 sm:text-theme-sm placeholder:text-gray-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-white/90"
        />
      </div>

      {errorMessage && <InlineError>{errorMessage}</InlineError>}

      <button
        type="submit"
        disabled={isPending}
        aria-busy={isPending}
        className="w-full min-h-11 rounded-lg bg-brand-500 px-4 py-2.5 text-theme-sm font-medium text-white transition-colors hover:bg-brand-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isPending ? "Salvando…" : "Salvar alterações"}
      </button>
    </form>
  );
}
