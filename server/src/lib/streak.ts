import { goalStartDate, statusOn, targetOn, type TimelineEvent } from "./goal-timeline.js";

// F-07 History and streak — docs/sprints/sprint-2/F-07-history-streak.md §1.2 (BR-11).
export interface StreakDay {
  entryDate: string;
  value: number;
}

export interface StreakResult {
  current: number;
  longest: number;
  asOf: string;
}

export function addDays(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10);
}

export function calculateStreak(
  days: StreakDay[],
  events: TimelineEvent[],
  asOf: string,
  today: string,
): StreakResult {
  const start = goalStartDate(events, days);
  if (!start || start > asOf) {
    return { current: 0, longest: 0, asOf };
  }

  const entryMap = new Map(days.map((d) => [d.entryDate, d.value]));

  let longest = 0;
  let run = 0;
  for (let cur = start; cur <= asOf; cur = addDays(cur, 1)) {
    const status = statusOn(events, cur, "ACTIVE");
    if (status === "PAUSED") continue;
    if (status === "ARCHIVED") {
      run = 0;
      continue;
    }
    const val = entryMap.get(cur);
    if (val === undefined && cur === today) {
      // Today is still open until logged: does not break the run, does not increment it.
      continue;
    }
    const target = targetOn(events, cur, 0);
    if (val !== undefined && val >= target) {
      run += 1;
      if (run > longest) longest = run;
    } else {
      run = 0;
    }
  }

  let current = 0;
  for (let cur = asOf; cur >= start; cur = addDays(cur, -1)) {
    const status = statusOn(events, cur, "ACTIVE");
    if (status === "PAUSED") continue;
    if (status === "ARCHIVED") break;
    const val = entryMap.get(cur);
    if (val === undefined && cur === today) {
      continue;
    }
    const target = targetOn(events, cur, 0);
    if (val !== undefined && val >= target) {
      current += 1;
    } else {
      break;
    }
  }

  return { current, longest, asOf };
}
