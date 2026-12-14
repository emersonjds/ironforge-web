export function formatSessionDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
}

/** `null` quando a sessão ainda está em andamento — quem chama decide o rótulo. */
export function formatDuration(
  startedAt: string,
  endedAt: string | null,
): string | null {
  if (endedAt == null) return null;

  const minutes = Math.round(
    (new Date(endedAt).getTime() - new Date(startedAt).getTime()) / 60_000,
  );
  if (!Number.isFinite(minutes) || minutes < 0) return null;

  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return hours > 0 ? `${hours}h ${remainder}min` : `${remainder}min`;
}

/** Dias corridos entre `since` e `now`, arredondado para baixo (0 = hoje). */
export function daysSince(since: string, now: Date = new Date()): number {
  const diffMs = now.getTime() - new Date(since).getTime();
  return Math.max(0, Math.floor(diffMs / (24 * 60 * 60 * 1000)));
}
