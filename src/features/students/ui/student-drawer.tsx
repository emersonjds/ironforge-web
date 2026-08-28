"use client";

import {
  useEffect,
  useRef,
  useState,
  useCallback,
  useId,
  type KeyboardEvent,
  type FormEvent,
  type RefObject,
} from "react";
import type { Athlete, Experience, Goal, UnitSystem } from "@/entities/athlete";
import { CurrentPlanCard } from "@/features/plans";
import { MeasurementsCard } from "@/features/measurements";
import { lockBodyScroll } from "@/shared/lib/scroll-lock";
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

const STATUS_LABEL: Record<Athlete["status"], string> = {
  pending: "Convite pendente",
  active: "Ativo",
  suspended: "Suspenso",
  terminated: "Encerrado",
};

function initials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

interface StudentDrawerProps {
  athlete: Athlete | null;
  triggerRef: RefObject<HTMLElement | null>;
  onClose: () => void;
}

export function StudentDrawer({ athlete, triggerRef, onClose }: StudentDrawerProps) {
  const isOpen = athlete !== null;

  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const goalId = useId();
  const levelId = useId();
  const unitId = useId();
  const weightId = useId();
  const restrictionsId = useId();

  const [goal, setGoal] = useState<Goal>("hypertrophy");
  const [experienceLevel, setExperienceLevel] = useState<Experience>("beginner");
  const [unitSystem, setUnitSystem] = useState<UnitSystem>("kg");
  const [bodyweight, setBodyweight] = useState("");
  const [restrictions, setRestrictions] = useState("");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const { mutate, isPending, reset } = useUpdateAthlete(athlete?.id ?? "");

  useEffect(() => {
    if (athlete) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setGoal(athlete.goal);
      setExperienceLevel(athlete.experienceLevel);
      setUnitSystem(athlete.unitSystem);
      setBodyweight(athlete.bodyweightKg != null ? String(athlete.bodyweightKg) : "");
      setRestrictions(athlete.restrictions.join(", "));
      setFeedback(null);
      reset();
    }
  }, [athlete, reset]);

  useEffect(() => {
    if (isOpen) {
      const id = setTimeout(() => closeButtonRef.current?.focus(), 50);
      return () => clearTimeout(id);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen && triggerRef.current) {
      triggerRef.current.focus();
    }
  }, [isOpen, triggerRef]);

  useEffect(() => {
    if (!isOpen) return;
    return lockBodyScroll();
  }, [isOpen]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "Tab") {
        const panel = panelRef.current;
        if (!panel) return;
        const focusable = panel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!first || !last) return;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    },
    [onClose],
  );

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!athlete) return;

    const parsedWeight = bodyweight.trim() === "" ? null : Number(bodyweight);
    setFeedback(null);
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
        onSuccess: () => setFeedback({ type: "success", text: "Alterações salvas." }),
        onError: () => setFeedback({ type: "error", text: "Erro ao salvar. Tente novamente." }),
      },
    );
  }

  // Fechado sai do DOM: o conteúdo dispara as consultas do aluno, e mantê-lo
  // montado buscaria medidas e plano de alguém que ninguém está olhando.
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-999999 flex items-center justify-center p-4 sm:p-6">
      <div aria-hidden="true" onClick={onClose} className="absolute inset-0 bg-black/40" />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="student-drawer-title"
        onKeyDown={handleKeyDown}
        className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl dark:bg-gray-900"
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
          <h2 id="student-drawer-title" className="text-title-sm font-semibold text-gray-800 dark:text-white/90">
            Perfil do aluno
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="flex size-11 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200"
          >
            <svg aria-hidden="true" className="size-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {athlete && (
          <div className="flex-1 overflow-y-auto px-5 py-6 space-y-6">
            <div className="flex items-center gap-4">
              <div
                aria-hidden="true"
                className="flex size-14 shrink-0 items-center justify-center rounded-full bg-brand-100 text-lg font-semibold text-brand-500 dark:bg-brand-500/20 dark:text-brand-accent"
              >
                {initials(athlete.displayName)}
              </div>
              <div>
                <p className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
                  {athlete.displayName}
                </p>
                <p className="text-theme-xs text-gray-500 dark:text-gray-400">{athlete.email}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {athlete.status !== "active" && (
                    <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-theme-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                      {STATUS_LABEL[athlete.status]}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <hr className="border-gray-200 dark:border-gray-800" />

            <CurrentPlanCard athleteId={athlete.id} athleteName={athlete.displayName} />

            <hr className="border-gray-200 dark:border-gray-800" />

            <MeasurementsCard athleteId={athlete.id} athleteName={athlete.displayName} />

            <hr className="border-gray-200 dark:border-gray-800" />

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
                  className="mt-1 block w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-base text-gray-800 sm:text-theme-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-white/90"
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
                  className="mt-1 block w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-base text-gray-800 sm:text-theme-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-white/90"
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
                  className="mt-1 block w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-base text-gray-800 sm:text-theme-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-white/90"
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
                  className="mt-1 block w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-base text-gray-800 sm:text-theme-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-white/90"
                />
              </div>

              <div>
                <label htmlFor={restrictionsId} className="block text-theme-xs font-medium text-gray-700 dark:text-gray-300">
                  Restrições (separadas por vírgula)
                </label>
                <input
                  id={restrictionsId}
                  type="text"
                  value={restrictions}
                  onChange={(e) => setRestrictions(e.target.value)}
                  placeholder="ex.: lesão no ombro, hérnia de disco"
                  disabled={isPending}
                  className="mt-1 block w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-base text-gray-800 sm:text-theme-sm placeholder:text-gray-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-white/90"
                />
              </div>

              {feedback && (
                <p
                  role="status"
                  aria-live="polite"
                  className={[
                    "rounded-lg px-3 py-2 text-theme-xs font-medium",
                    feedback.type === "success"
                      ? "bg-success-50 text-success-700 dark:bg-success-500/10 dark:text-success-400"
                      : "bg-error-50 text-error-600 dark:bg-error-500/10 dark:text-error-400",
                  ].join(" ")}
                >
                  {feedback.text}
                </p>
              )}

              <button
                type="submit"
                disabled={isPending}
                aria-busy={isPending}
                className="w-full rounded-lg bg-brand-500 px-4 py-2.5 text-theme-sm font-medium text-white transition-colors hover:bg-brand-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isPending ? "Salvando…" : "Salvar alterações"}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
