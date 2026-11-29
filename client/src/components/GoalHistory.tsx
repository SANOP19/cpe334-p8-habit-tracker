import { useState } from "react";
import { apiRequest, ApiError } from "../api";
import { ErrorMessage } from "./ErrorMessage";
import { Loading } from "./Loading";

// F-07 History and streak — docs/sprints/sprint-2/F-07-history-streak.md §4 (AC-48).
interface GoalHistoryEvent {
  type: string;
  dailyTarget: number;
  effectiveDate: string;
  createdAt: string;
}

interface GoalHistoryDay {
  entryId: number;
  entryDate: string;
  value: number;
  note: string | null;
  dailyTarget: number;
  percent: number;
  achieved: boolean;
  version: number;
}

interface GoalHistoryData {
  goalId: number;
  status: string;
  dailyTarget: number;
  unit: string;
  events: GoalHistoryEvent[];
  days: GoalHistoryDay[];
  streak: { current: number; longest: number; asOf: string };
}

function formatEvent(ev: GoalHistoryEvent, unit: string): string {
  switch (ev.type) {
    case "CREATED":
      return `Created with a target of ${ev.dailyTarget} ${unit} — ${ev.effectiveDate}`;
    case "TARGET_REVISED":
      return `Target changed to ${ev.dailyTarget} ${unit} — ${ev.effectiveDate}`;
    case "PAUSED":
      return `Paused — ${ev.effectiveDate}`;
    case "RESUMED":
      return `Resumed — ${ev.effectiveDate}`;
    case "ARCHIVED":
      return `Archived — ${ev.effectiveDate}`;
    default:
      return `${ev.type} — ${ev.effectiveDate}`;
  }
}

const dayLabel = (n: number) => (n === 1 ? "day" : "days");

export function GoalHistory({ goalId }: { goalId: number }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<GoalHistoryData | null>(null);

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (!next) return;

    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{ history: GoalHistoryData }>(`/api/goals/${goalId}/history`);
      setHistory(res.history);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load history.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-2">
      <button type="button" className="btn btn-sm btn-outline-secondary" onClick={toggle}>
        Goal history
      </button>

      {open && (
        <div className="mt-2 p-2 bg-light rounded border small">
          {loading && <Loading label="Loading history" />}
          {error && <ErrorMessage message={error} />}
          {!loading && !error && history && (
            <>
              <p className="fw-semibold mb-2">
                {`Current streak: ${history.streak.current} ${dayLabel(history.streak.current)} · Longest streak: ${history.streak.longest} ${dayLabel(history.streak.longest)}`}
              </p>

              {history.events.length > 0 && (
                <ul className="list-unstyled mb-2 text-muted">
                  {history.events.map((ev, i) => (
                    <li key={`${ev.type}-${ev.effectiveDate}-${i}`} style={{ overflowWrap: "anywhere" }}>
                      {formatEvent(ev, history.unit)}
                    </li>
                  ))}
                </ul>
              )}

              {history.days.length === 0 ? (
                <p className="text-muted mb-0">No activity logged yet.</p>
              ) : (
                <ul className="list-unstyled mb-0">
                  {history.days.map((d) => (
                    <li key={d.entryId} className="py-1 border-top" style={{ overflowWrap: "anywhere" }}>
                      <span className="badge text-bg-light border me-2">{d.entryDate}</span>
                      <span>{`${d.value} ${history.unit}`}</span>
                      <span className="text-muted ms-2">{`target ${d.dailyTarget} ${history.unit}`}</span>
                      <span className="ms-2">{`${d.percent}%`}</span>
                      {d.achieved && <span className="badge text-bg-success ms-2">Achieved</span>}
                      {d.version > 0 && <span className="badge text-bg-secondary ms-2">Edited</span>}
                      {d.note && <span className="text-muted ms-2">{d.note}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
