// F-06 goal timeline — docs/sprints/sprint-2/F-06-goal-lifecycle.md §1.2, §3 (BR-10, BR-14).
// Pure helpers over a goal's events; used by progress (F-05 v1.3), history (F-07) and summaries (F-08).

export type GoalEventKind = "CREATED" | "TARGET_REVISED" | "PAUSED" | "RESUMED" | "ARCHIVED";
export type GoalStatusValue = "ACTIVE" | "PAUSED" | "ARCHIVED";

export interface TimelineEvent {
  id: number;
  type: GoalEventKind | string;
  dailyTarget: number;
  effectiveDate: string; // YYYY-MM-DD, Asia/Bangkok
}

// Oldest first: by effective date, then by id (the event stored last wins on the same day).
function ordered<T extends TimelineEvent>(events: T[]): T[] {
  return [...events].sort((a, b) =>
    a.effectiveDate === b.effectiveDate ? a.id - b.id : a.effectiveDate < b.effectiveDate ? -1 : 1,
  );
}

function lastOnOrBefore<T extends TimelineEvent>(events: T[], date: string): T | undefined {
  let found: T | undefined;
  for (const event of ordered(events)) {
    if (event.effectiveDate > date) break;
    found = event;
  }
  return found;
}

/** Target that applies on `date`: latest event on or before it; before the first event the first event's target. */
export function targetOn(events: TimelineEvent[], date: string, fallbackTarget: number): number {
  if (events.length === 0) return fallbackTarget;
  const event = lastOnOrBefore(events, date) ?? ordered(events)[0];
  return event.dailyTarget;
}

/** Status after the last event of `date`; ACTIVE before the first event; the goal's own status without events. */
export function statusOn(events: TimelineEvent[], date: string, fallbackStatus: string): string {
  if (events.length === 0) return fallbackStatus;
  let status: string = "ACTIVE";
  for (const event of ordered(events)) {
    if (event.effectiveDate > date) break;
    if (event.type === "CREATED" || event.type === "RESUMED") status = "ACTIVE";
    else if (event.type === "PAUSED") status = "PAUSED";
    else if (event.type === "ARCHIVED") status = "ARCHIVED";
    // TARGET_REVISED keeps the previous status.
  }
  return status;
}

/** Earliest of the first event date and the first entry date; null when there is neither. */
export function goalStartDate(events: TimelineEvent[], entries: Array<{ entryDate: string }>): string | null {
  const dates = [...events.map((e) => e.effectiveDate), ...entries.map((e) => e.entryDate)];
  if (dates.length === 0) return null;
  return dates.reduce((min, d) => (d < min ? d : min));
}

/** Asia/Bangkok calendar day of a UTC instant (same rule as the migration backfill). */
export function bangkokDayOf(instant: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant);
}
