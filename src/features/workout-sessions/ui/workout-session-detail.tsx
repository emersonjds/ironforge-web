import { useWorkoutSession } from "../api/use-workout-session";

interface WorkoutSessionDetailProps {
  sessionId: string;
}

export function WorkoutSessionDetail({ sessionId }: WorkoutSessionDetailProps) {
  const { data, isLoading, isError, refetch } = useWorkoutSession(sessionId);

  if (isLoading) {
    return (
      <p
        role="status"
        aria-live="polite"
        className="text-theme-xs text-gray-400"
      >
        Carregando séries…
      </p>
    );
  }

  if (isError || !data) {
    return (
      <div className="rounded-lg bg-error-50 px-3 py-2.5 dark:bg-error-500/10">
        <p
          role="alert"
          className="text-theme-xs text-error-600 dark:text-error-400"
        >
          Não foi possível carregar as séries deste treino.
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-1.5 text-theme-xs font-medium text-brand-500 hover:text-brand-600"
        >
          Tentar de novo
        </button>
      </div>
    );
  }

  const sets = [...data.sets].sort((a, b) => a.setIndex - b.setIndex);

  return (
    <div className="space-y-3">
      {data.notes && (
        <div className="rounded-lg bg-brand-50 px-3 py-2.5 dark:bg-brand-500/[0.12]">
          <p className="text-theme-xs font-medium text-brand-600 dark:text-brand-accent">
            Observação do aluno
          </p>
          <p className="mt-0.5 text-theme-sm text-gray-700 dark:text-gray-300">
            {data.notes}
          </p>
        </div>
      )}

      {sets.length === 0 ? (
        <p className="text-theme-xs text-gray-500 dark:text-gray-400">
          Nenhuma série registrada.
        </p>
      ) : (
        <ul className="space-y-1.5">
          {sets.map((set) => (
            <li
              key={set.id}
              className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-theme-xs dark:border-gray-800"
            >
              <div className="flex items-center justify-between">
                <span className="text-gray-500 dark:text-gray-400">
                  Série {set.setIndex + 1}
                </span>
                <span className="text-gray-700 dark:text-gray-300">
                  {set.weight} kg × {set.reps} reps · RIR {set.rir ?? "—"}
                </span>
              </div>
              {set.notes && (
                <p className="mt-1 text-gray-500 dark:text-gray-400">
                  {set.notes}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
