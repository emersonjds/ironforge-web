"use client";

import { ApiError } from "@/shared/lib/api/client";
import { useWorkoutSessions } from "../api/use-workout-sessions";
import { useSessionSetCounts } from "../api/use-session-set-counts";
import { daysSince } from "../lib/format";
import { WorkoutSessionItem } from "./workout-session-item";

interface WorkoutSessionsCardProps {
  athleteId: string;
}

const INACTIVITY_THRESHOLD_DAYS = 7;

export function WorkoutSessionsCard({ athleteId }: WorkoutSessionsCardProps) {
  const { data, isLoading, isError, error, refetch } = useWorkoutSessions(athleteId);
  const sessions = data?.items ?? [];
  const setCounts = useSessionSetCounts(sessions.map((session) => session.id));
  const notFound = error instanceof ApiError && error.status === 404;

  const lastSession = [...sessions].sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0] ?? null;
  const inactiveDays = lastSession ? daysSince(lastSession.startedAt) : null;
  const isInactive = inactiveDays != null && inactiveDays > INACTIVITY_THRESHOLD_DAYS;

  return (
    <section aria-labelledby="workout-sessions-heading" className="space-y-3">
      <h3
        id="workout-sessions-heading"
        className="text-theme-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400"
      >
        Treinos executados
      </h3>

      {isLoading ? (
        <p role="status" aria-live="polite" className="text-theme-sm text-gray-400">
          Carregando treinos…
        </p>
      ) : notFound ? (
        <p className="text-theme-sm text-gray-400 dark:text-gray-500">
          Treinos indisponíveis para este aluno.
        </p>
      ) : isError ? (
        <div className="rounded-lg bg-error-50 px-3 py-2.5 dark:bg-error-500/10">
          <p role="alert" className="text-theme-xs text-error-600 dark:text-error-400">
            Não foi possível carregar os treinos deste aluno.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-1.5 text-theme-xs font-medium text-brand-500 hover:text-brand-600"
          >
            Tentar de novo
          </button>
        </div>
      ) : sessions.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-200 p-4 text-center dark:border-gray-800">
          <p className="text-theme-sm text-gray-500 dark:text-gray-400">Este aluno ainda não treinou.</p>
        </div>
      ) : (
        <>
          {inactiveDays != null && (
            <p
              className={
                isInactive
                  ? "inline-flex items-center rounded-full bg-warning-50 px-2.5 py-1 text-theme-xs font-medium text-warning-700 dark:bg-warning-500/15 dark:text-warning-400"
                  : "text-theme-xs text-gray-500 dark:text-gray-400"
              }
            >
              {inactiveDays === 0 ? "Treinou hoje" : `${inactiveDays} ${inactiveDays === 1 ? "dia" : "dias"} sem treinar`}
            </p>
          )}

          <ul className="space-y-2">
            {sessions.map((session) => (
              <WorkoutSessionItem key={session.id} session={session} setCount={setCounts.get(session.id) ?? null} />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
