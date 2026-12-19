"use client";

import type { ApexOptions } from "apexcharts";
import dynamic from "next/dynamic";
import { useState } from "react";
import Label from "@/components/form/Label";
import Select from "@/components/form/Select";
import { useExerciseNames } from "@/entities/exercise";
import { Card } from "@/shared/ui/card";
import { InlineError } from "@/shared/ui/inline-error";
import { useLoadHistory, usePersonalRecords } from "../api/load-history";
import { buildExerciseEvolution } from "../lib/build-exercise-evolution";

const ReactApexChart = dynamic(() => import("react-apexcharts"), {
  ssr: false,
});

interface LoadEvolutionCardProps {
  athleteId: string;
}

const CHART_SESSIONS = 12;
const TABLE_SESSIONS = 5;

const formatKg = (value: number) =>
  `${value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} kg`;

const formatDate = (iso: string) => new Date(iso).toLocaleDateString("pt-BR");

const cssToken = (name: string) =>
  typeof window === "undefined"
    ? ""
    : getComputedStyle(document.documentElement).getPropertyValue(name).trim();

const chartOptions = (categories: string[]): ApexOptions => ({
  legend: { show: true, position: "top", horizontalAlign: "left" },
  colors: [cssToken("--color-brand-500"), cssToken("--color-brand-300")],
  chart: { type: "line", height: 240, toolbar: { show: false } },
  stroke: { curve: "straight", width: [2, 2] },
  markers: { size: 4, strokeWidth: 2, hover: { size: 6 } },
  grid: {
    xaxis: { lines: { show: false } },
    yaxis: { lines: { show: true } },
  },
  dataLabels: { enabled: false },
  xaxis: {
    type: "category",
    categories,
    axisBorder: { show: false },
    axisTicks: { show: false },
    tooltip: { enabled: false },
  },
  yaxis: { labels: { formatter: (value) => formatKg(value) } },
});

export function LoadEvolutionCard({ athleteId }: LoadEvolutionCardProps) {
  const records = usePersonalRecords(athleteId);
  const recordList = records.data ?? [];
  const names = useExerciseNames(recordList.map((record) => record.exerciseId));
  const [chosenExerciseId, setChosenExerciseId] = useState("");
  const latestExerciseId =
    recordList.reduce<(typeof recordList)[number] | undefined>(
      (latest, record) =>
        !latest || record.performedAt > latest.performedAt ? record : latest,
      undefined,
    )?.exerciseId ?? "";
  const exerciseId = chosenExerciseId || latestExerciseId;
  const history = useLoadHistory(athleteId, exerciseId);
  const points = buildExerciseEvolution(history.data ?? []);
  const chartPoints = points.slice(-CHART_SESSIONS);
  const lastSessions = points.slice(-TABLE_SESSIONS).reverse();

  const isLoading =
    records.isLoading || (exerciseId !== "" && history.isLoading);
  const isError = records.isError || history.isError;

  return (
    <Card as="section" aria-labelledby="load-evolution-heading">
      <div className="px-5 py-4">
        <h3
          id="load-evolution-heading"
          className="text-theme-sm font-semibold text-gray-800 dark:text-white/90"
        >
          Evolução de carga
        </h3>
      </div>

      <div className="space-y-4 px-5 pb-5">
        {isError ? (
          <InlineError>
            Não foi possível carregar a evolução de carga.
          </InlineError>
        ) : records.isSuccess && recordList.length === 0 ? (
          <p className="text-theme-sm text-gray-500 dark:text-gray-400">
            Este aluno ainda não registrou séries.
          </p>
        ) : (
          <>
            {recordList.length > 0 && (
              <div className="max-w-sm">
                <Label htmlFor="load-evolution-exercise">Exercício</Label>
                <Select
                  id="load-evolution-exercise"
                  placeholder="Escolha um exercício"
                  value={exerciseId}
                  onChange={setChosenExerciseId}
                  options={recordList.map((record) => ({
                    value: record.exerciseId,
                    label: names.get(record.exerciseId) ?? "Exercício",
                  }))}
                />
              </div>
            )}

            {isLoading ? (
              <div
                role="status"
                aria-label="Carregando evolução de carga"
                className="h-60 w-full animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800"
              />
            ) : (
              <>
                <div
                  role="img"
                  aria-label={`Melhor carga e 1RM estimado nas últimas ${chartPoints.length} sessões`}
                  className="min-w-0"
                >
                  <ReactApexChart
                    type="line"
                    height={240}
                    options={chartOptions(
                      chartPoints.map((point) =>
                        formatDate(point.performedAt).slice(0, 5),
                      ),
                    )}
                    series={[
                      {
                        name: "Melhor carga",
                        data: chartPoints.map((point) => point.weight),
                      },
                      {
                        name: "1RM estimado",
                        data: chartPoints.map((point) => point.e1rm),
                      },
                    ]}
                  />
                </div>

                <div>
                  <h4 className="mb-2 text-theme-sm font-medium text-gray-800 dark:text-white/90">
                    Últimas sessões
                  </h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-theme-sm text-gray-700 dark:text-gray-300">
                      <thead className="text-theme-xs text-gray-500 dark:text-gray-400">
                        <tr>
                          <th scope="col" className="py-2 pr-4 font-medium">
                            Data
                          </th>
                          <th scope="col" className="py-2 pr-4 font-medium">
                            Melhor série
                          </th>
                          <th scope="col" className="py-2 font-medium">
                            1RM estimado
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                        {lastSessions.map((point) => (
                          <tr key={point.sessionId}>
                            <td className="py-2 pr-4 whitespace-nowrap">
                              {formatDate(point.performedAt)}
                            </td>
                            <td className="py-2 pr-4 whitespace-nowrap">{`${formatKg(point.weight)} × ${point.reps}`}</td>
                            <td className="py-2 whitespace-nowrap">
                              {formatKg(point.e1rm)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </Card>
  );
}
