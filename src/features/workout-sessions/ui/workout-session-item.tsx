import { useState } from "react";
import type { WorkoutSession } from "@/entities/workout-session";
import { formatDuration, formatSessionDate } from "../lib/format";
import { WorkoutSessionDetail } from "./workout-session-detail";

interface WorkoutSessionItemProps {
  session: WorkoutSession;
  setCount: number | null;
}

export function WorkoutSessionItem({ session, setCount }: WorkoutSessionItemProps) {
  const [isOpen, setIsOpen] = useState(false);
  const duration = formatDuration(session.startedAt, session.endedAt);
  const inProgress = session.endedAt === null;

  return (
    <li className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
            {formatSessionDate(session.startedAt)}
          </p>
          <p className="mt-0.5 text-theme-xs text-gray-500 dark:text-gray-400">
            {inProgress ? "Em andamento" : (duration ?? "—")}
            {" · "}
            {setCount == null ? "…" : `${setCount} ${setCount === 1 ? "série" : "séries"}`}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {inProgress && (
            <span className="inline-flex items-center rounded-full bg-warning-50 px-2 py-0.5 text-theme-xs font-medium text-warning-700 dark:bg-warning-500/15 dark:text-warning-400">
              Em andamento
            </span>
          )}
          {session.notes && (
            <span className="inline-flex items-center rounded-full bg-brand-50 px-2 py-0.5 text-theme-xs font-medium text-brand-600 dark:bg-brand-500/15 dark:text-brand-accent">
              Com observação
            </span>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        className="mt-2 text-theme-xs font-medium text-brand-500 hover:text-brand-600"
      >
        {isOpen ? "Ocultar séries" : "Ver séries"}
      </button>

      {isOpen && (
        <div className="mt-2">
          <WorkoutSessionDetail sessionId={session.id} />
        </div>
      )}
    </li>
  );
}
