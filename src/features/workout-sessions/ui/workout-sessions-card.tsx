"use client";

import { useEffect } from "react";
import Badge from "@/components/ui/badge/Badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ApiError } from "@/shared/lib/api/client";
import { Card } from "@/shared/ui/card";
import { LoadMore } from "@/shared/ui/load-more";
import { useWorkoutSessions } from "../api/use-workout-sessions";
import { daysSince } from "../lib/format";
import { WorkoutSessionItem } from "./workout-session-item";

interface WorkoutSessionsCardProps {
  athleteId: string;
  focusSessionId?: string | null;
}

const INACTIVITY_THRESHOLD_DAYS = 7;
const FOCUS_SEARCH_MAX_PAGES = 10;

export function WorkoutSessionsCard({
  athleteId,
  focusSessionId = null,
}: WorkoutSessionsCardProps) {
  const {
    items: sessions,
    data,
    isLoading,
    isError,
    error,
    refetch,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
  } = useWorkoutSessions(athleteId);
  const loadedPages = data?.pages.length ?? 0;
  const focusMissing =
    focusSessionId != null &&
    !sessions.some((session) => session.id === focusSessionId);

  useEffect(() => {
    if (
      focusMissing &&
      hasNextPage &&
      !isFetchingNextPage &&
      !isFetchNextPageError &&
      loadedPages < FOCUS_SEARCH_MAX_PAGES
    ) {
      fetchNextPage();
    }
  }, [
    focusMissing,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    loadedPages,
    fetchNextPage,
  ]);

  const notFound = error instanceof ApiError && error.status === 404;

  const lastSession =
    [...sessions].sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0] ??
    null;
  const inactiveDays = lastSession ? daysSince(lastSession.startedAt) : null;
  const isInactive =
    inactiveDays != null && inactiveDays > INACTIVITY_THRESHOLD_DAYS;

  return (
    <Card
      as="section"
      aria-labelledby="workout-sessions-heading"
      className="overflow-hidden"
    >
      <div className="flex items-center justify-between gap-3 px-5 py-4">
        <h3
          id="workout-sessions-heading"
          className="text-theme-sm font-semibold text-gray-800 dark:text-white/90"
        >
          Treinos executados
        </h3>
        {inactiveDays != null && (
          <Badge size="sm" color={isInactive ? "warning" : "light"}>
            {inactiveDays === 0
              ? "Treinou hoje"
              : `${inactiveDays} ${inactiveDays === 1 ? "dia" : "dias"} sem treinar`}
          </Badge>
        )}
      </div>

      <div className="px-5 pb-5">
        {isLoading ? (
          <p
            role="status"
            aria-live="polite"
            className="text-theme-sm text-gray-400"
          >
            Carregando treinos…
          </p>
        ) : notFound ? (
          <p className="text-theme-sm text-gray-400 dark:text-gray-500">
            Treinos indisponíveis para este aluno.
          </p>
        ) : isError && !isFetchNextPageError ? (
          <div className="rounded-lg bg-error-50 px-3 py-2.5 dark:bg-error-500/10">
            <p
              role="alert"
              className="text-theme-xs text-error-600 dark:text-error-400"
            >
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
            <p className="text-theme-sm text-gray-500 dark:text-gray-400">
              Este aluno ainda não treinou.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-y border-gray-100 dark:border-gray-800">
                    {["Data", "Duração", "Séries", "Observação", ""].map(
                      (label, index) => (
                        <TableCell
                          key={label || index}
                          isHeader
                          className={`px-4 py-3 text-theme-xs font-medium text-gray-500 dark:text-gray-400 ${
                            index === 4 ? "text-right" : "text-left"
                          }`}
                        >
                          {label}
                        </TableCell>
                      ),
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sessions.map((session) => (
                    <WorkoutSessionItem
                      key={session.id}
                      session={session}
                      isFocused={session.id === focusSessionId}
                    />
                  ))}
                </TableBody>
              </Table>
            </div>
            <div className="mt-4">
              <LoadMore
                hasNextPage={hasNextPage}
                isFetchingNextPage={isFetchingNextPage}
                isFetchNextPageError={isFetchNextPageError}
                fetchNextPage={fetchNextPage}
              />
            </div>
          </>
        )}
      </div>
    </Card>
  );
}
