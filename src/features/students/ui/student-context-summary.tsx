import type { Athlete } from "@/entities/athlete";
import { Card } from "@/shared/ui/card";
import { PencilIcon } from "@/icons";
import { GOAL_LABEL, LEVEL_LABEL } from "./student-profile-form";

function formatWeight(athlete: Athlete): string {
  if (athlete.bodyweightKg == null) return "—";
  const unit = athlete.unitSystem === "kg" ? "kg" : "lb";
  return `${athlete.bodyweightKg} ${unit}`;
}

interface SummaryField {
  label: string;
  value: string;
}

function fieldsFor(athlete: Athlete): SummaryField[] {
  return [
    { label: "Objetivo", value: GOAL_LABEL[athlete.goal] },
    { label: "Nível", value: LEVEL_LABEL[athlete.experienceLevel] },
    { label: "Peso atual", value: formatWeight(athlete) },
    { label: "E-mail", value: athlete.email },
  ];
}

interface StudentContextSummaryProps {
  athlete: Athlete;
  onEditProfile: () => void;
}

/**
 * Contexto do aluno visível fora da aba Perfil — em especial as restrições,
 * que quem monta treino precisa ver sem trocar de aba (risco de prescrição).
 * Mesmo componente para as duas apresentações: chips no mobile, card lateral
 * no desktop, alternando só via `lg:`.
 */
export function StudentContextSummary({ athlete, onEditProfile }: StudentContextSummaryProps) {
  const fields = fieldsFor(athlete);
  const hasRestrictions = athlete.restrictions.length > 0;
  const restrictionsText = hasRestrictions ? athlete.restrictions.join(", ") : "Sem restrições registradas";

  return (
    <div className="lg:order-2 lg:w-80 lg:shrink-0">
      <div className="flex flex-wrap gap-2 lg:hidden" aria-label="Contexto do aluno">
        {fields
          .filter((field) => field.label !== "E-mail")
          .map((field) => (
            <span
              key={field.label}
              className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 text-theme-xs text-gray-600 dark:bg-white/5 dark:text-gray-300"
            >
              <span className="font-medium text-gray-500 dark:text-gray-400">{field.label}:</span> {field.value}
            </span>
          ))}
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-theme-xs ${
            hasRestrictions
              ? "bg-warning-50 text-warning-600 dark:bg-warning-500/15 dark:text-orange-400"
              : "bg-gray-100 text-gray-500 dark:bg-white/5 dark:text-gray-400"
          }`}
        >
          <span className="font-medium">Restrições:</span> {restrictionsText}
        </span>
      </div>

      <Card as="aside" aria-label="Contexto do aluno" className="hidden p-5 lg:block">
        <h2 className="mb-4 text-theme-sm font-semibold text-gray-800 dark:text-white/90">Contexto do aluno</h2>

        <dl className="grid grid-cols-2 gap-4">
          {fields.map((field) => (
            <div key={field.label}>
              <dt className="mb-1 text-theme-xs text-gray-500 dark:text-gray-400">{field.label}</dt>
              <dd className="text-theme-sm font-medium text-gray-800 dark:text-white/90">{field.value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-4 border-t border-gray-200 pt-4 dark:border-stroke-dark">
          <p className="mb-1 text-theme-xs text-gray-500 dark:text-gray-400">Restrições</p>
          <p
            className={
              hasRestrictions
                ? "text-theme-sm font-medium text-gray-800 dark:text-white/90"
                : "text-theme-sm text-gray-400 dark:text-gray-500"
            }
          >
            {restrictionsText}
          </p>
        </div>

        <button
          type="button"
          onClick={onEditProfile}
          className="mt-4 inline-flex min-h-11 items-center gap-1.5 text-theme-xs font-medium text-brand-500 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 dark:text-brand-accent"
        >
          <PencilIcon className="size-4" />
          Editar perfil
        </button>
      </Card>
    </div>
  );
}
