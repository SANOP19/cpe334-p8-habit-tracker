// F-08 summary periods — docs/sprints/sprint-2/F-08-summaries.md §1.2 (FR-13, NFR-09).
// Dates are Asia/Bangkok calendar days written as YYYY-MM-DD; the arithmetic is done on UTC dates.

export type Period = "week" | "month";

const toDate = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
const toDay = (date: Date) => date.toISOString().slice(0, 10);

export function addDays(day: string, delta: number): string {
  const date = toDate(day);
  date.setUTCDate(date.getUTCDate() + delta);
  return toDay(date);
}

/** Week = Monday..Sunday containing `day`; month = the calendar month containing `day`. */
export function periodBounds(period: Period, day: string): { start: string; end: string } {
  const date = toDate(day);
  if (period === "week") {
    const sinceMonday = (date.getUTCDay() + 6) % 7; // Monday = 0 … Sunday = 6
    const start = addDays(day, -sinceMonday);
    return { start, end: addDays(start, 6) };
  }
  const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
  const end = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0));
  return { start: toDay(start), end: toDay(end) };
}
