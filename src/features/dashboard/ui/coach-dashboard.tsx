"use client";

import Link from "next/link";
import {
  type Athlete,
  GoalSchema,
  useAthleteCount,
  useAthleteGoalCounts,
} from "@/entities/athlete";
import { Card } from "@/shared/ui/card";
import { useCoachDashboard } from "../api/use-coach-dashboard";

const GOAL_LABEL: Record<Athlete["goal"], string> = {
  hypertrophy: "Hipertrofia",
  strength: "Força",
  cutting: "Cutting",
  recomp: "Recomp",
};

const ATTENTION_LABEL: Record<"pending" | "suspended", string> = {
  pending: "Convite pendente",
  suspended: "Suspenso",
};

const DAY_MS = 24 * 60 * 60 * 1000;

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function inactivityLabel(lastSessionAt: string | null): string {
  if (!lastSessionAt) return "Ainda não treinou";
  const days = Math.floor((Date.now() - Date.parse(lastSessionAt)) / DAY_MS);
  return `Sem treinar há ${plural(days, "dia")}`;
}

function endDateLabel(endDate: string): string {
  const [, month, day] = endDate.split("-");
  return `termina em ${day}/${month}`;
}

function ListSkeleton() {
  return (
    <div aria-hidden="true" className="mt-4 space-y-3">
      <div className="h-11 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />
      <div className="h-11 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />
    </div>
  );
}

function StudentLink({ id, name }: { id: string; name: string }) {
  return (
    <Link
      href={`/students/${id}`}
      className="inline-flex min-h-11 items-center text-theme-sm font-medium text-gray-800 hover:text-brand-600 dark:text-white/90 dark:hover:text-brand-on-dark"
    >
      {name}
    </Link>
  );
}

function Kpi({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <Card className="p-5">
      <p className="text-theme-sm text-gray-500 dark:text-gray-400">{label}</p>
      <p className="mt-2 text-title-sm font-bold text-gray-800 dark:text-white/90">
        {value}
      </p>
      {hint ? <p className="mt-1 text-theme-xs text-gray-400">{hint}</p> : null}
    </Card>
  );
}

export function CoachDashboard() {
  const active = useAthleteCount("active");
  const pending = useAthleteCount("pending", 5);
  const suspended = useAthleteCount("suspended", 5);
  const goalCounts = useAthleteGoalCounts();
  const training = useCoachDashboard();
  const queries = [active, pending, suspended, training, ...goalCounts];

  const isLoading = queries.some((query) => query.isLoading);
  const isError = queries.some((query) => query.isError);
  const refetch = () => {
    for (const query of queries) if (query.isError) void query.refetch();
  };
  const activeTotal = active.data?.total ?? 0;
  const pendingTotal = pending.data?.total ?? 0;
  const suspendedTotal = suspended.data?.total ?? 0;

  const byGoal = GoalSchema.options
    .map((goal, index): [Athlete["goal"], number] => [
      goal,
      goalCounts[index].data?.total ?? 0,
    ])
    .filter(([, total]) => total > 0);
  const maxGoal = Math.max(1, ...byGoal.map(([, total]) => total));

  const needsAttention = [
    ...(pending.data?.items ?? []),
    ...(suspended.data?.items ?? []),
  ].filter(
    (a): a is Athlete & { status: "pending" | "suspended" } =>
      a.status === "pending" || a.status === "suspended",
  );

  if (isError) {
    return (
      <Card variant="alert" role="alert" className="p-6 text-center">
        <p className="text-theme-sm text-error-600 dark:text-error-400">
          Não foi possível carregar o painel.
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="btn-primary mt-3 px-4 py-2 text-theme-sm"
        >
          Tentar de novo
        </button>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">
          Visão geral
        </h1>
        <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
          O resumo da sua operação como personal.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-4">
        <Kpi
          label="Treinos hoje"
          value={training.data?.today.sessionsCompleted ?? "—"}
          hint={
            training.data
              ? plural(training.data.today.athletesTrained, "aluno")
              : undefined
          }
        />
        <Kpi
          label="Adesão da semana"
          value={
            training.data
              ? `${Math.round(training.data.week.adherenceRate * 100)}%`
              : "—"
          }
          hint={
            training.data
              ? `${training.data.week.athletesTrained} de ${plural(training.data.week.activeAthletes, "aluno")} ${training.data.week.activeAthletes === 1 ? "ativo" : "ativos"}`
              : undefined
          }
        />
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Kpi
          label="Alunos ativos"
          value={isLoading ? "—" : activeTotal}
          hint="relação ativa"
        />
        <Kpi
          label="Convites pendentes"
          value={isLoading ? "—" : pendingTotal}
          hint="aguardando aceite"
        />
        <Kpi
          label="Suspensos"
          value={isLoading ? "—" : suspendedTotal}
          hint="acesso bloqueado"
        />
        <Kpi
          label="Total de alunos"
          value={isLoading ? "—" : activeTotal + pendingTotal + suspendedTotal}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card as="section" className="p-5 lg:col-span-1">
          <h2 className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
            Alunos por objetivo
          </h2>
          <ul className="mt-4 space-y-3">
            {isLoading ? (
              <li className="text-theme-sm text-gray-400">Carregando…</li>
            ) : byGoal.length === 0 ? (
              <li className="text-theme-sm text-gray-400">Sem dados ainda.</li>
            ) : (
              byGoal.map(([goal, n]) => (
                <li key={goal}>
                  <div className="flex justify-between text-theme-xs text-gray-500 dark:text-gray-400">
                    <span>{GOAL_LABEL[goal]}</span>
                    <span>{n}</span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-gray-100 dark:bg-gray-800">
                    <div
                      className="h-2 rounded-full bg-brand-500 dark:bg-brand-on-dark"
                      style={{ width: `${(n / maxGoal) * 100}%` }}
                    />
                  </div>
                </li>
              ))
            )}
          </ul>
        </Card>

        <Card as="section" className="p-5 lg:col-span-2">
          <h2 className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
            Precisam de atenção
          </h2>
          {isLoading ? (
            <p className="mt-4 text-theme-sm text-gray-400">Carregando…</p>
          ) : (
            <ul className="mt-4 divide-y divide-gray-100 dark:divide-gray-700">
              {needsAttention.slice(0, 5).map((a) => (
                <li
                  key={a.id}
                  className="flex items-center justify-between py-3"
                >
                  <span className="text-theme-sm font-medium text-gray-800 dark:text-white/90">
                    {a.displayName}
                  </span>
                  <span className="rounded-full bg-warning-50 px-2.5 py-0.5 text-theme-xs font-medium text-warning-700 dark:bg-warning-500/15 dark:text-warning-400">
                    {ATTENTION_LABEL[a.status]}
                  </span>
                </li>
              ))}
              {needsAttention.length === 0 ? (
                <li className="py-3 text-theme-sm text-gray-400">
                  Tudo em dia
                </li>
              ) : null}
            </ul>
          )}
          {training.data ? (
            <ul className="mt-2 divide-y divide-gray-100 border-t border-gray-100 dark:divide-gray-700 dark:border-gray-700">
              {training.data.attention.inactiveAthletes.map((athlete) => (
                <li
                  key={athlete.athleteId}
                  className="flex flex-wrap items-center justify-between gap-x-3 py-1"
                >
                  <StudentLink
                    id={athlete.athleteId}
                    name={athlete.athleteName}
                  />
                  <span className="text-theme-xs text-gray-500 dark:text-gray-400">
                    {inactivityLabel(athlete.lastSessionAt)}
                  </span>
                </li>
              ))}
              {training.data.attention.inactiveAthletes.length === 0 ? (
                <li className="py-3 text-theme-sm text-gray-400">
                  Todos os alunos treinaram nos últimos 7 dias.
                </li>
              ) : null}
            </ul>
          ) : null}
          <Link
            href="/retention"
            className="mt-2 inline-flex min-h-11 items-center text-theme-sm font-medium text-brand-600 hover:underline dark:text-brand-on-dark"
          >
            Ver radar de retenção
          </Link>
        </Card>
      </div>

      <Card as="section" className="p-5">
        <h2 className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
          Planos terminando
        </h2>
        {training.data ? (
          <ul className="mt-4 divide-y divide-gray-100 dark:divide-gray-700">
            {training.data.plansEnding.map((plan) => (
              <li
                key={plan.assignmentId}
                className="flex flex-wrap items-center justify-between gap-x-3 py-1"
              >
                <div className="min-w-0">
                  <StudentLink id={plan.athleteId} name={plan.athleteName} />
                  <p className="text-theme-xs text-gray-500 dark:text-gray-400">
                    {plan.planName}
                  </p>
                </div>
                <span className="text-theme-xs text-gray-500 dark:text-gray-400">
                  {endDateLabel(plan.endDate)}
                </span>
              </li>
            ))}
            {training.data.plansEnding.length === 0 ? (
              <li className="py-3 text-theme-sm text-gray-400">
                Nenhum plano termina nos próximos 14 dias.
              </li>
            ) : null}
          </ul>
        ) : (
          <ListSkeleton />
        )}
      </Card>
    </div>
  );
}
