"use client";

import {
  buildConsistencyGrid,
  type ConsistencyLevel,
} from "@/entities/workout-session";
import { Card } from "@/shared/ui/card";
import { InlineError } from "@/shared/ui/inline-error";
import {
  CONSISTENCY_WEEKS,
  useConsistencySessions,
} from "../api/use-consistency-sessions";

interface ConsistencyGridCardProps {
  athleteId: string;
}

const LEVEL_CLASS: Record<ConsistencyLevel, string> = {
  0: "bg-gray-100 dark:bg-gray-800",
  1: "bg-brand-200 dark:bg-brand-400",
  2: "bg-brand-300 dark:bg-brand-on-dark",
  3: "bg-brand-400 dark:bg-brand-accent",
  4: "bg-brand-500 dark:bg-brand-accent-hover",
};

const LEVELS: ConsistencyLevel[] = [0, 1, 2, 3, 4];

const daysLabel = (count: number) =>
  `${count} ${count === 1 ? "dia" : "dias"} com treino`;

const cellTitle = (date: Date, count: number) =>
  `${date.toLocaleDateString("pt-BR")}: ${
    count === 0
      ? "sem treino"
      : `${count} ${count === 1 ? "treino" : "treinos"}`
  }`;

export function ConsistencyGridCard({ athleteId }: ConsistencyGridCardProps) {
  const { data, isLoading, isError, refetch } =
    useConsistencySessions(athleteId);
  const grid = buildConsistencyGrid(data ?? [], CONSISTENCY_WEEKS);
  const trainedDays = grid.flat().filter((cell) => cell.count > 0).length;

  return (
    <Card as="section" aria-labelledby="consistency-heading">
      <div className="px-5 py-4">
        <h3
          id="consistency-heading"
          className="text-theme-sm font-semibold text-gray-800 dark:text-white/90"
        >
          Frequência
        </h3>
        <p className="text-theme-xs text-gray-500 dark:text-gray-400">
          Últimas {CONSISTENCY_WEEKS} semanas
        </p>
      </div>

      <div className="px-5 pb-5">
        {isLoading ? (
          <div
            role="status"
            aria-label="Carregando frequência"
            className="aspect-[26/7] w-full max-w-sm animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800"
          />
        ) : isError ? (
          <div>
            <InlineError>
              Não foi possível carregar a frequência deste aluno.
            </InlineError>
            <button
              type="button"
              onClick={() => refetch()}
              className="min-h-11 text-theme-sm font-medium text-brand-500 hover:text-brand-600 dark:text-brand-accent dark:hover:text-brand-accent-hover"
            >
              Tentar de novo
            </button>
          </div>
        ) : (
          <>
            <div
              role="img"
              aria-label={`${daysLabel(trainedDays)} nas últimas ${CONSISTENCY_WEEKS} semanas`}
              className="grid w-full max-w-sm grid-flow-col grid-cols-[repeat(26,minmax(0,1fr))] grid-rows-7 gap-0.5"
            >
              {grid.flat().map((cell) => (
                <span
                  key={cell.date.toDateString()}
                  aria-hidden="true"
                  title={cellTitle(cell.date, cell.count)}
                  className={`aspect-square rounded-[2px] ${LEVEL_CLASS[cell.level]}`}
                />
              ))}
            </div>

            <div className="mt-3 flex max-w-sm flex-wrap items-center justify-between gap-2 text-theme-xs text-gray-500 dark:text-gray-400">
              <p>
                {trainedDays === 0
                  ? "Nenhum treino finalizado no período."
                  : daysLabel(trainedDays)}
              </p>
              <div className="flex items-center gap-1" aria-hidden="true">
                <span>Menos</span>
                {LEVELS.map((level) => (
                  <span
                    key={level}
                    className={`size-2.5 rounded-[2px] ${LEVEL_CLASS[level]}`}
                  />
                ))}
                <span>Mais</span>
              </div>
            </div>
          </>
        )}
      </div>
    </Card>
  );
}
