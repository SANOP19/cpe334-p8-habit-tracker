import { useEffect, useState } from "react";
import { apiRequest } from "../api";
import type { TodayReminder } from "../types";
import { EmptyState } from "./EmptyState";

// F-09 Today's schedule — docs/sprints/sprint-3/F-09-reminders.md v1.1 §4 (FR-14, BR-12, AC-62).
// `version` changes after a reminder is added or deleted, so the list is requested again.
export function TodaySchedule({ version }: { version: number }) {
  const [reminders, setReminders] = useState<TodayReminder[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setFailed(false);
    apiRequest<{ reminders: TodayReminder[] }>("/api/reminders/today")
      .then((data) => {
        if (!active) return;
        if (Array.isArray(data?.reminders)) setReminders(data.reminders);
        else setFailed(true);
      })
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [version]);

  return (
    // v1.1: a section, not a Bootstrap .card — rows repeat activity names that existing tests use to find goal cards.
    <section className="border rounded mb-4" aria-labelledby="today-schedule-heading">
      <div className="p-3">
        <h2 id="today-schedule-heading" className="h5 mb-2">Today's schedule</h2>
        {/* v1.1 §4: quiet loading and failure text (no role="status"/"alert") */}
        {failed ? (
          <p className="small text-muted mb-2">Today's schedule is not available right now.</p>
        ) : reminders === null ? (
          <p className="small text-muted mb-2">Loading today's schedule...</p>
        ) : reminders.length === 0 ? (
          <EmptyState message="No reminders today." />
        ) : (
          <ul className="list-group list-group-flush small mb-2">
            {reminders.map((r) => (
              <li key={r.reminderId} className="list-group-item px-0" style={{ overflowWrap: "anywhere" }}>
                {`${r.time} · ${r.templateName}`}
              </li>
            ))}
          </ul>
        )}
        <p className="small text-muted mb-0">Reminders are shown in the app only — nothing is sent.</p>
      </div>
    </section>
  );
}
