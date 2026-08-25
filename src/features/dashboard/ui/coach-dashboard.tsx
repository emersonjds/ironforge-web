"use client";

import { filterAthletes, useCoachAthletes, type AthleteListItem } from "@/entities/athlete";
import { Card } from "@/shared/ui/card";

const GOAL_LABEL: Record<AthleteListItem["goal"], string> = {
  hypertrophy: "Hipertrofia",
  strength: "Força",
  cutting: "Cutting",
  recomp: "Recomp",
};

function Kpi({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <Card className="p-5">
      <p className="text-theme-sm text-gray-500 dark:text-gray-400">{label}</p>
      <p className="mt-2 text-title-sm font-bold text-gray-800 dark:text-white/90">{value}</p>
      {hint ? <p className="mt-1 text-theme-xs text-gray-400">{hint}</p> : null}
    </Card>
  );
}

export function CoachDashboard() {
  const { data, isLoading, isError, refetch } = useCoachAthletes();

  const items = data?.items ?? [];
  const active = items.filter((a) => a.relationStatus === "active").length;
  const noPlan = items.filter((a) => !a.hasActivePlan).length;
  const inactive = filterAthletes(items, { search: "", quickFilter: { kind: "inactive" } }).length;
  const adherence = items.length ? Math.round(((items.length - inactive) / items.length) * 100) : 0;

  const byGoal = items.reduce<Record<string, number>>((acc, a) => {
    acc[a.goal] = (acc[a.goal] ?? 0) + 1;
    return acc;
  }, {});
  const maxGoal = Math.max(1, ...Object.values(byGoal));

  if (isError) {
    return (
      <Card variant="alert" role="alert" className="p-6 text-center">
        <p className="text-theme-sm text-error-600 dark:text-error-400">Não foi possível carregar o painel.</p>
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
        <h1 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">Visão geral</h1>
        <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
          O resumo da sua operação como personal.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Kpi label="Alunos ativos" value={isLoading ? "—" : active} hint="relação ativa" />
        <Kpi label="Sem plano ativo" value={isLoading ? "—" : noPlan} hint="precisam de atribuição" />
        <Kpi label="Inativos 7d+" value={isLoading ? "—" : inactive} hint="sem treinar há 7 dias" />
        <Kpi label="Adesão" value={isLoading ? "—" : `${adherence}%`} hint="treinaram na semana" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card as="section" className="p-5 lg:col-span-1">
          <h2 className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">Alunos por objetivo</h2>
          <ul className="mt-4 space-y-3">
            {Object.entries(byGoal).length === 0 ? (
              <li className="text-theme-sm text-gray-400">Sem dados ainda.</li>
            ) : (
              Object.entries(byGoal).map(([goal, n]) => (
                <li key={goal}>
                  <div className="flex justify-between text-theme-xs text-gray-500 dark:text-gray-400">
                    <span>{GOAL_LABEL[goal as AthleteListItem["goal"]]}</span>
                    <span>{n}</span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-gray-100 dark:bg-gray-800">
                    <div className="h-2 rounded-full bg-brand-500 dark:bg-brand-on-dark" style={{ width: `${(n / maxGoal) * 100}%` }} />
                  </div>
                </li>
              ))
            )}
          </ul>
        </Card>

        <Card as="section" className="p-5 lg:col-span-2">
          <h2 className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">Precisam de atenção</h2>
          {isLoading ? (
            <p className="mt-4 text-theme-sm text-gray-400">Carregando…</p>
          ) : (
            <ul className="mt-4 divide-y divide-gray-100 dark:divide-gray-700">
              {items.filter((a) => !a.hasActivePlan || a.lastSessionAt === null).slice(0, 5).map((a) => (
                <li key={a.athleteId} className="flex items-center justify-between py-3">
                  <span className="text-theme-sm font-medium text-gray-800 dark:text-white/90">{a.displayName}</span>
                  <span className="rounded-full bg-warning-50 px-2.5 py-0.5 text-theme-xs font-medium text-warning-700 dark:bg-warning-500/15 dark:text-warning-400">
                    {!a.hasActivePlan ? "Sem plano" : "Inativo"}
                  </span>
                </li>
              ))}
              {items.filter((a) => !a.hasActivePlan || a.lastSessionAt === null).length === 0 ? (
                <li className="py-3 text-theme-sm text-gray-400">Tudo em dia</li>
              ) : null}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
