"use client";

import Link from "next/link";
import { useState } from "react";
import type { RetentionReason } from "@/shared/lib/api/retention";
import { Card } from "@/shared/ui/card";
import { useCoachRetention } from "../api/use-coach-retention";

const INACTIVE_DAY_OPTIONS = [3, 7, 14, 30];

function dayMonth(isoDate: string): string {
  const [, month, day] = isoDate.split("-");
  return `${day}/${month}`;
}

function reasonLabel(reason: RetentionReason): string {
  switch (reason.type) {
    case "inactive":
      if (reason.days === null) return "Ainda não treinou";
      return `Sem treinar há ${reason.days} ${reason.days === 1 ? "dia" : "dias"}`;
    case "load_stalled":
      return `Carga parada em ${reason.exerciseName} (${reason.topWeight} kg)`;
    case "plan_ending":
      return `Plano termina em ${dayMonth(reason.endDate)}`;
  }
}

function messageFor(athleteName: string, reason: RetentionReason): string {
  const firstName = athleteName.split(" ")[0];
  switch (reason.type) {
    case "inactive":
      return reason.days === null
        ? `Oi, ${firstName}! Seu treino já está no app. Que tal começar hoje? Se tiver dúvida, me chama.`
        : `Oi, ${firstName}! Senti sua falta nos treinos. Bora voltar esta semana? Qualquer coisa me chama.`;
    case "load_stalled":
      return `Oi, ${firstName}! Vi que a carga no ${reason.exerciseName} estabilizou. Vamos ajustar o treino para voltar a evoluir?`;
    case "plan_ending":
      return `Oi, ${firstName}! Seu plano atual termina em ${dayMonth(reason.endDate)}. Vamos conversar sobre a próxima fase?`;
  }
}

export function RetentionRadar() {
  const [inactiveDays, setInactiveDays] = useState(7);
  const retention = useCoachRetention(inactiveDays);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">
          Radar de retenção
        </h1>
        <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
          Alunos que podem estar perdendo o ritmo.
        </p>
      </header>

      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">Dias sem treinar</legend>
        {INACTIVE_DAY_OPTIONS.map((days) => {
          const active = days === inactiveDays;
          return (
            <button
              key={days}
              type="button"
              aria-pressed={active}
              onClick={() => setInactiveDays(days)}
              className={
                active
                  ? "inline-flex min-h-11 items-center rounded-full bg-brand-500 px-4 text-theme-sm font-medium text-white dark:bg-brand-on-dark dark:text-brand-on-dark-text"
                  : "inline-flex min-h-11 items-center rounded-full border border-gray-200 bg-white px-4 text-theme-sm font-medium text-gray-600 hover:bg-gray-50 dark:border-stroke-dark dark:bg-gray-900 dark:text-gray-300"
              }
            >
              {days} dias
            </button>
          );
        })}
      </fieldset>

      {retention.isError ? (
        <Card variant="alert" role="alert" className="p-6 text-center">
          <p className="text-theme-sm text-error-600 dark:text-error-400">
            Não foi possível carregar o radar.
          </p>
          <button
            type="button"
            onClick={() => void retention.refetch()}
            className="btn-primary mt-3 px-4 py-2 text-theme-sm"
          >
            Tentar de novo
          </button>
        </Card>
      ) : !retention.data ? (
        <div aria-hidden="true" className="space-y-3">
          <div className="h-20 animate-pulse rounded-2xl bg-gray-100 dark:bg-gray-800" />
          <div className="h-20 animate-pulse rounded-2xl bg-gray-100 dark:bg-gray-800" />
        </div>
      ) : retention.data.items.length === 0 ? (
        <Card className="p-6 text-center">
          <p className="text-theme-sm text-gray-500 dark:text-gray-400">
            Nenhum aluno em risco com esse filtro.
          </p>
        </Card>
      ) : (
        <Card as="section" className="p-5">
          <ul className="divide-y divide-gray-100 dark:divide-gray-700">
            {retention.data.items.map((athlete) => (
              <li
                key={athlete.athleteId}
                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <Link
                    href={`/students/${athlete.athleteId}`}
                    className="inline-flex min-h-11 items-center text-theme-sm font-medium text-gray-800 hover:text-brand-600 dark:text-white/90 dark:hover:text-brand-on-dark"
                  >
                    {athlete.athleteName}
                  </Link>
                  <ul className="flex flex-wrap gap-2">
                    {athlete.reasons.map((reason) => (
                      <li
                        key={reason.type}
                        className="rounded-full bg-warning-50 px-2.5 py-0.5 text-theme-xs font-medium text-warning-700 dark:bg-warning-500/15 dark:text-warning-400"
                      >
                        {reasonLabel(reason)}
                      </li>
                    ))}
                  </ul>
                </div>
                {athlete.reasons[0] ? (
                  <a
                    href={`https://wa.me/${athlete.phone ?? ""}?text=${encodeURIComponent(messageFor(athlete.athleteName, athlete.reasons[0]))}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Mandar mensagem no WhatsApp para ${athlete.athleteName}`}
                    className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full border border-gray-200 px-4 text-theme-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-stroke-dark dark:text-gray-300 dark:hover:bg-white/5"
                  >
                    Mandar mensagem
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
