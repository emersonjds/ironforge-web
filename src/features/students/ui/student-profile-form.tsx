"use client";

import { type FormEvent, useId, useState } from "react";
import InputField from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import Select from "@/components/form/Select";
import type { Athlete, Experience, Goal, UnitSystem } from "@/entities/athlete";
import { ApiError } from "@/shared/lib/api/client";
import { formatPhone, isPhone } from "@/shared/lib/phone";
import { Card } from "@/shared/ui/card";
import { InlineError } from "@/shared/ui/inline-error";
import { useToast } from "@/shared/ui/toast";
import { useUpdateAthlete } from "../api/use-update-athlete";

export const GOAL_LABEL: Record<Goal, string> = {
  hypertrophy: "Hipertrofia",
  strength: "Força",
  cutting: "Cutting",
  recomp: "Recomp",
};

export const LEVEL_LABEL: Record<Experience, string> = {
  beginner: "Iniciante",
  intermediate: "Intermediário",
  advanced: "Avançado",
};

const WEIGHT_UNIT_LABEL: Record<UnitSystem, string> = {
  kg: "kg",
  lb: "lb",
};

const GOAL_OPTIONS = Object.entries(GOAL_LABEL).map(([value, label]) => ({
  value,
  label,
}));
const LEVEL_OPTIONS = Object.entries(LEVEL_LABEL).map(([value, label]) => ({
  value,
  label,
}));
const UNIT_OPTIONS = [
  { value: "kg", label: "Quilos (kg)" },
  { value: "lb", label: "Libras (lb)" },
];

interface FormSnapshot {
  goal: Goal;
  experienceLevel: Experience;
  unitSystem: UnitSystem;
  bodyweight: string;
  restrictions: string;
  phone: string;
}

const PHONE_ERROR = "Confira o número com DDD.";

function snapshotFromAthlete(athlete: Athlete): FormSnapshot {
  return {
    goal: athlete.goal,
    experienceLevel: athlete.experienceLevel,
    unitSystem: athlete.unitSystem,
    bodyweight:
      athlete.bodyweightKg != null ? String(athlete.bodyweightKg) : "",
    restrictions: athlete.restrictions.join(", "),
    phone: athlete.phone ? formatPhone(athlete.phone) : "",
  };
}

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
  phone: string;
  setPhone: (value: string) => void;
  isDirty: boolean;
  errorMessage: string | null;
  isPending: boolean;
  handleSubmit: (e: FormEvent) => void;
}

/**
 * Estado do formulário vive fora do painel que o renderiza: precisa
 * sobreviver à troca de abas, então quem chama este hook é o dono da tela,
 * não o componente de aba que monta e desmonta.
 */
export function useStudentProfileForm(
  athlete: Athlete,
): StudentProfileFormState {
  const [initial] = useState(() => snapshotFromAthlete(athlete));

  const [goal, setGoal] = useState<Goal>(initial.goal);
  const [experienceLevel, setExperienceLevel] = useState<Experience>(
    initial.experienceLevel,
  );
  const [unitSystem, setUnitSystem] = useState<UnitSystem>(initial.unitSystem);
  const [bodyweight, setBodyweight] = useState(initial.bodyweight);
  const [restrictions, setRestrictions] = useState(initial.restrictions);
  const [phone, setPhone] = useState(initial.phone);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState<FormSnapshot>(initial);

  const toast = useToast();
  const { mutate, isPending } = useUpdateAthlete(athlete.id);

  const isDirty =
    goal !== savedSnapshot.goal ||
    experienceLevel !== savedSnapshot.experienceLevel ||
    unitSystem !== savedSnapshot.unitSystem ||
    bodyweight !== savedSnapshot.bodyweight ||
    restrictions !== savedSnapshot.restrictions ||
    phone !== savedSnapshot.phone;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!isDirty) return;

    const trimmedPhone = phone.trim();
    if (trimmedPhone !== "" && !isPhone(trimmedPhone)) {
      setErrorMessage(PHONE_ERROR);
      return;
    }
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
        phone: trimmedPhone === "" ? null : trimmedPhone,
      },
      {
        onSuccess: () => {
          setSavedSnapshot({
            goal,
            experienceLevel,
            unitSystem,
            bodyweight,
            restrictions,
            phone,
          });
          toast.success("Alterações salvas.");
        },
        onError: (error) =>
          setErrorMessage(
            error instanceof ApiError && error.status === 422
              ? PHONE_ERROR
              : "Não foi possível salvar. Tente novamente.",
          ),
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
    phone,
    setPhone,
    isDirty,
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
  const restrictionsHeadingId = useId();
  const restrictionsHintId = useId();
  const phoneId = useId();
  const phoneHintId = useId();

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
    phone,
    setPhone,
    isDirty,
    errorMessage,
    isPending,
    handleSubmit,
  } = form;

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Card className="space-y-6 p-5">
        <section>
          <h3 className="mb-3 text-theme-sm font-semibold text-gray-800 dark:text-white/90">
            Direção do treino
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="max-w-xs">
              <Label htmlFor={goalId}>Objetivo</Label>
              <Select
                id={goalId}
                options={GOAL_OPTIONS}
                value={goal}
                onChange={(value) => setGoal(value as Goal)}
                disabled={isPending}
              />
            </div>
            <div className="max-w-xs">
              <Label htmlFor={levelId}>Nível de experiência</Label>
              <Select
                id={levelId}
                options={LEVEL_OPTIONS}
                value={experienceLevel}
                onChange={(value) => setExperienceLevel(value as Experience)}
                disabled={isPending}
              />
            </div>
          </div>
        </section>

        <section className="border-t border-gray-200 pt-6 dark:border-stroke-dark">
          <h3 className="mb-3 text-theme-sm font-semibold text-gray-800 dark:text-white/90">
            Corpo e unidades
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="max-w-xs">
              <Label htmlFor={unitId}>Sistema de unidades</Label>
              <Select
                id={unitId}
                options={UNIT_OPTIONS}
                value={unitSystem}
                onChange={(value) => setUnitSystem(value as UnitSystem)}
                disabled={isPending}
              />
            </div>
            <div className="max-w-[10rem]">
              <Label
                htmlFor={weightId}
              >{`Peso corporal (${WEIGHT_UNIT_LABEL[unitSystem]})`}</Label>
              <InputField
                id={weightId}
                type="number"
                inputMode="decimal"
                min="0"
                step={0.1}
                value={bodyweight}
                onChange={(e) => setBodyweight(e.target.value)}
                disabled={isPending}
                className="tabular-nums"
              />
            </div>
          </div>
        </section>

        <section className="border-t border-gray-200 pt-6 dark:border-stroke-dark">
          <h3
            id={restrictionsHeadingId}
            className="mb-3 text-theme-sm font-semibold text-gray-800 dark:text-white/90"
          >
            Restrições
          </h3>
          <InputField
            id={restrictionsId}
            type="text"
            value={restrictions}
            onChange={(e) => setRestrictions(e.target.value)}
            placeholder="ex.: lesão no ombro, hérnia de disco"
            disabled={isPending}
            aria-labelledby={restrictionsHeadingId}
            aria-describedby={restrictionsHintId}
          />
          <p
            id={restrictionsHintId}
            className="mt-1.5 text-theme-xs text-gray-500 dark:text-gray-400"
          >
            Separe várias restrições por vírgula.
          </p>
        </section>

        <section className="border-t border-gray-200 pt-6 dark:border-stroke-dark">
          <h3 className="mb-3 text-theme-sm font-semibold text-gray-800 dark:text-white/90">
            Contato
          </h3>
          <div className="max-w-xs">
            <Label htmlFor={phoneId}>WhatsApp do aluno</Label>
            <InputField
              id={phoneId}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(11) 98765-4321"
              disabled={isPending}
              aria-describedby={phoneHintId}
            />
          </div>
          <p
            id={phoneHintId}
            className="mt-1.5 text-theme-xs text-gray-500 dark:text-gray-400"
          >
            Usado para falar com o aluno pelo WhatsApp e, depois, para lembrar
            da mensalidade.
          </p>
        </section>

        {errorMessage && <InlineError>{errorMessage}</InlineError>}

        <div className="flex border-t border-gray-200 pt-6 dark:border-stroke-dark sm:justify-end">
          <button
            type="submit"
            disabled={isPending || !isDirty}
            aria-busy={isPending}
            className="btn-primary min-h-11 w-full px-4 py-2.5 text-theme-sm sm:w-auto"
          >
            {isPending ? "Salvando…" : "Salvar alterações"}
          </button>
        </div>
      </Card>
    </form>
  );
}
