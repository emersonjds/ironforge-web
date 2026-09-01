import { useState } from "react";
import type { WorkoutSession } from "@/entities/workout-session";
import { TableCell, TableRow } from "@/components/ui/table";
import Badge from "@/components/ui/badge/Badge";
import { formatDuration, formatSessionDate } from "../lib/format";
import { WorkoutSessionDetail } from "./workout-session-detail";

interface WorkoutSessionItemProps {
  session: WorkoutSession;
  setCount: number | null;
}

const CELL = "px-4 py-3 text-theme-sm text-gray-700 dark:text-gray-300";

export function WorkoutSessionItem({ session, setCount }: WorkoutSessionItemProps) {
  const [isOpen, setIsOpen] = useState(false);
  const duration = formatDuration(session.startedAt, session.endedAt);
  const inProgress = session.endedAt === null;

  return (
    <>
      <TableRow className="border-t border-gray-100 dark:border-gray-800">
        <TableCell className={`${CELL} font-medium text-gray-800 dark:text-white/90`}>
          {formatSessionDate(session.startedAt)}
        </TableCell>
        <TableCell className={`${CELL} tabular-nums`}>
          {inProgress ? <Badge size="sm" color="warning">Em andamento</Badge> : (duration ?? "—")}
        </TableCell>
        <TableCell className={`${CELL} tabular-nums`}>
          {setCount == null ? "…" : `${setCount} ${setCount === 1 ? "série" : "séries"}`}
        </TableCell>
        <TableCell className={CELL}>
          {session.notes ? (
            <Badge size="sm" color="primary">
              Com observação
            </Badge>
          ) : (
            <span className="text-gray-400 dark:text-gray-500">—</span>
          )}
        </TableCell>
        <TableCell className={`${CELL} text-right`}>
          <button
            type="button"
            onClick={() => setIsOpen((v) => !v)}
            aria-expanded={isOpen}
            className="min-h-11 text-theme-xs font-medium text-brand-500 transition-colors hover:text-brand-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
          >
            {isOpen ? "Ocultar séries" : "Ver séries"}
          </button>
        </TableCell>
      </TableRow>

      {isOpen && (
        <TableRow>
          <TableCell colSpan={5} className="px-4 pb-4">
            <WorkoutSessionDetail sessionId={session.id} />
          </TableCell>
        </TableRow>
      )}
    </>
  );
}
