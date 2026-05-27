import type { AthleteListItem } from "@/entities/athlete";

const GOAL_LABEL: Record<AthleteListItem["goal"], string> = {
  hypertrophy: "Hipertrofia",
  strength: "Força",
  cutting: "Cutting",
  recomp: "Recomp",
};
const LEVEL_LABEL: Record<AthleteListItem["experienceLevel"], string> = {
  beginner: "Iniciante",
  intermediate: "Intermediário",
  advanced: "Avançado",
};

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

function PlanBadge({ active }: { active: boolean }) {
  return active ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-0.5 text-theme-xs font-medium text-brand-500 dark:bg-brand-500/15 dark:text-brand-400">
      <span aria-hidden className="size-1.5 rounded-full bg-brand-500 dark:bg-brand-400" />
      Plano ativo
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-0.5 text-theme-xs font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-400">
      Sem plano
    </span>
  );
}

const COLS = ["Aluno", "Objetivo", "Nível", "Plano", "Última sessão"];

export function StudentsTable({
  items,
  isLoading,
}: {
  items: AthleteListItem[];
  isLoading?: boolean;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
      <table className="min-w-full text-left" aria-busy={isLoading ? true : undefined}>
        <thead>
          <tr className="border-b border-gray-200 dark:border-gray-800">
            {COLS.map((c) => (
              <th
                key={c}
                scope="col"
                className="px-5 py-3 text-theme-xs font-medium text-gray-500 dark:text-gray-400"
              >
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
          {isLoading
            ? Array.from({ length: 5 }).map((_, i) => (
                <tr key={`sk-${i}`}>
                  {COLS.map((c) => (
                    <td key={c} className="px-5 py-4">
                      <div className="h-4 w-24 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
                    </td>
                  ))}
                </tr>
              ))
            : items.map((a) => (
                <tr key={a.athleteId} className="hover:bg-gray-50 dark:hover:bg-white/[0.02]">
                  <td className="px-5 py-4 text-theme-sm font-medium text-gray-800 dark:text-white/90">
                    {a.displayName}
                  </td>
                  <td className="px-5 py-4 text-theme-sm text-gray-600 dark:text-gray-300">
                    {GOAL_LABEL[a.goal]}
                  </td>
                  <td className="px-5 py-4 text-theme-sm text-gray-600 dark:text-gray-300">
                    {LEVEL_LABEL[a.experienceLevel]}
                  </td>
                  <td className="px-5 py-4">
                    <PlanBadge active={a.hasActivePlan} />
                  </td>
                  <td className="px-5 py-4 text-theme-sm text-gray-600 dark:text-gray-300">
                    {formatDate(a.lastSessionAt)}
                  </td>
                </tr>
              ))}
        </tbody>
      </table>
    </div>
  );
}
