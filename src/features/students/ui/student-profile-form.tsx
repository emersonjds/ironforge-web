"use client";

import { useId, useState, type FormEvent } from "react";
import type { Athlete, Experience, Goal, UnitSystem } from "@/entities/athlete";
import Label from "@/components/form/Label";
import Select from "@/components/form/Select";
import InputField from "@/components/form/input/InputField";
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

const GOAL_OPTIONS = Object.entries(GOAL_LABEL).map(([value, label]) => ({ value, label }));
const LEVEL_OPTIONS = Object.entries(LEVEL_LABEL).map(([value, label]) => ({ value, label }));
const UNIT_OPTIONS = [
  { value: "kg", label: "Quilos (kg)" },
  { value: "lb", label: "Libras (lb)" },
];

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
        <Label htmlFor={goalId}>Objetivo</Label>
        <Select
          id={goalId}
          options={GOAL_OPTIONS}
          value={goal}
          onChange={(value) => setGoal(value as Goal)}
          disabled={isPending}
        />
      </div>

      <div>
        <Label htmlFor={levelId}>Nível de experiência</Label>
        <Select
          id={levelId}
          options={LEVEL_OPTIONS}
          value={experienceLevel}
          onChange={(value) => setExperienceLevel(value as Experience)}
          disabled={isPending}
        />
      </div>

      <div>
        <Label htmlFor={unitId}>Sistema de unidades</Label>
        <Select
          id={unitId}
          options={UNIT_OPTIONS}
          value={unitSystem}
          onChange={(value) => setUnitSystem(value as UnitSystem)}
          disabled={isPending}
        />
      </div>

      <div>
        <Label htmlFor={weightId}>Peso corporal (kg)</Label>
        <InputField
          id={weightId}
          type="number"
          inputMode="decimal"
          min="0"
          step={0.1}
          value={bodyweight}
          onChange={(e) => setBodyweight(e.target.value)}
          disabled={isPending}
        />
      </div>

      <div>
        <Label htmlFor={restrictionsId}>Restrições (separadas por vírgula)</Label>
        <InputField
          id={restrictionsId}
          type="text"
          value={restrictions}
          onChange={(e) => setRestrictions(e.target.value)}
          placeholder="ex.: lesão no ombro, hérnia de disco"
          disabled={isPending}
        />
      </div>

      {errorMessage && <InlineError>{errorMessage}</InlineError>}

      <button
        type="submit"
        disabled={isPending}
        aria-busy={isPending}
        className="btn-primary min-h-11 w-full px-4 py-2.5 text-theme-sm"
      >
        {isPending ? "Salvando…" : "Salvar alterações"}
      </button>
    </form>
  );
}
