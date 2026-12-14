export function formatMetric(
  value: number | null,
  unit: string,
  digits = 1,
): string {
  return value == null
    ? "—"
    : `${value.toLocaleString("pt-BR", { maximumFractionDigits: digits })} ${unit}`;
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("pt-BR");
}

export function formatDelta(
  current: number | null,
  previous: number | null,
  unit: string,
): string | null {
  if (current == null || previous == null) return null;
  const diff = current - previous;
  if (diff === 0) return null;
  const sign = diff > 0 ? "+" : "";
  return `${sign}${diff.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} ${unit}`;
}
