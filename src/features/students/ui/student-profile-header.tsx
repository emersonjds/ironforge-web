"use client";

import Link from "next/link";
import Badge from "@/components/ui/badge/Badge";
import type { Athlete } from "@/entities/athlete";
import { daysSince, useWorkoutSessions } from "@/features/workout-sessions";
import { ChevronLeftIcon } from "@/icons";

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

type RecencyTone = "success" | "light" | "warning";

interface LastWorkoutInfo {
  label: string;
  tone: RecencyTone;
}

/**
 * Nunca "error": aluno sumido é um sinal de acompanhamento, não uma falha do
 * sistema, e o vermelho precisa sobrar para quando algo realmente quebra.
 */
function useLastWorkoutInfo(athleteId: string): LastWorkoutInfo {
  const { items: sessions, isLoading } = useWorkoutSessions(athleteId);
  if (isLoading) return { label: "Carregando treinos…", tone: "light" };

  if (sessions.length === 0)
    return { label: "Ainda não treinou", tone: "light" };

  const lastStartedAt = [...sessions].sort((a, b) =>
    b.startedAt.localeCompare(a.startedAt),
  )[0].startedAt;
  const days = daysSince(lastStartedAt);
  const label =
    days === 0
      ? "Treinou hoje"
      : `${days} ${days === 1 ? "dia" : "dias"} sem treinar`;
  const tone: RecencyTone =
    days <= 3 ? "success" : days <= 7 ? "light" : "warning";
  return { label, tone };
}

interface StudentProfileHeaderProps {
  athlete: Athlete;
}

export function StudentProfileHeader({ athlete }: StudentProfileHeaderProps) {
  const lastWorkout = useLastWorkoutInfo(athlete.id);

  return (
    <header className="space-y-3">
      <Link
        href="/students"
        className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-theme-sm text-gray-500 transition-colors hover:text-gray-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 dark:text-gray-400 dark:hover:text-gray-300"
      >
        <ChevronLeftIcon className="size-4" />
        Alunos
      </Link>

      <div className="flex items-center gap-3">
        <div
          aria-hidden="true"
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-100 text-theme-sm font-semibold text-brand-500 dark:bg-brand-500/20 dark:text-brand-accent"
        >
          {initials(athlete.displayName)}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-theme-sm font-semibold text-gray-800 dark:text-white/90">
            {athlete.displayName}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {athlete.status !== "active" && (
              <Badge size="sm" color="light">
                {STATUS_LABEL[athlete.status]}
              </Badge>
            )}
            <span aria-live="polite">
              <Badge size="sm" color={lastWorkout.tone}>
                {lastWorkout.label}
              </Badge>
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
