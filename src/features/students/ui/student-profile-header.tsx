"use client";

import Link from "next/link";
import type { Athlete } from "@/entities/athlete";
import { useWorkoutSessions, daysSince } from "@/features/workout-sessions";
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

function useLastWorkoutLabel(athleteId: string): string {
  const { data, isLoading } = useWorkoutSessions(athleteId);
  if (isLoading) return "Carregando treinos…";

  const sessions = data?.items ?? [];
  if (sessions.length === 0) return "Ainda não treinou";

  const lastStartedAt = [...sessions].sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0].startedAt;
  const days = daysSince(lastStartedAt);
  if (days === 0) return "Treinou hoje";
  return `${days} ${days === 1 ? "dia" : "dias"} sem treinar`;
}

interface StudentProfileHeaderProps {
  athlete: Athlete;
}

export function StudentProfileHeader({ athlete }: StudentProfileHeaderProps) {
  const lastWorkoutLabel = useLastWorkoutLabel(athlete.id);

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
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="truncate text-theme-sm font-semibold text-gray-800 dark:text-white/90">
              {athlete.displayName}
            </p>
            {athlete.status !== "active" && (
              <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-theme-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                {STATUS_LABEL[athlete.status]}
              </span>
            )}
          </div>
          <p className="truncate text-theme-xs text-gray-500 dark:text-gray-400">{athlete.email}</p>
          <p aria-live="polite" className="mt-0.5 text-theme-xs tabular-nums text-gray-500 dark:text-gray-400">
            {lastWorkoutLabel}
          </p>
        </div>
      </div>
    </header>
  );
}
