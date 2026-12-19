const DAY_MS = 86_400_000;

export function currentWeek(
  startDate: string,
  weeks: number,
  today: Date = new Date(),
): number {
  const [year, month, day] = startDate.slice(0, 10).split("-").map(Number);
  const start = new Date(year, month - 1, day);
  const todayMidnight = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );
  const elapsedDays = Math.round(
    (todayMidnight.getTime() - start.getTime()) / DAY_MS,
  );
  const week = Math.floor(elapsedDays / 7) + 1;
  return Math.min(Math.max(week, 1), weeks);
}
