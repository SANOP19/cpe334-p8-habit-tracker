import { useEffect, useState, type FormEvent } from "react";
import { apiRequest, ApiError } from "../api";
import type { DayCode, Goal, Reminder } from "../types";
import { ErrorMessage } from "./ErrorMessage";
import { Loading } from "./Loading";

// F-09 Reminders section of a goal card — docs/sprints/sprint-3/F-09-reminders.md v1.1 §4 (FR-14, BR-16).
const DAYS: Array<{ code: DayCode; label: string }> = [
  { code: "MON", label: "Mon" },
  { code: "TUE", label: "Tue" },
  { code: "WED", label: "Wed" },
  { code: "THU", label: "Thu" },
  { code: "FRI", label: "Fri" },
  { code: "SAT", label: "Sat" },
  { code: "SUN", label: "Sun" },
];
const dayLabel = (code: DayCode) => DAYS.find((d) => d.code === code)?.label ?? code;
const byTime = (a: Reminder, b: Reminder) => a.time.localeCompare(b.time);

interface GoalRemindersProps {
  goal: Goal;
  onChanged: () => void;
}

export function GoalReminders({ goal, onChanged }: GoalRemindersProps) {
  const [reminders, setReminders] = useState<Reminder[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [time, setTime] = useState("");
  const [days, setDays] = useState<DayCode[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const archived = goal.status === "ARCHIVED";

  useEffect(() => {
    let active = true;
    apiRequest<{ reminders: Reminder[] }>(`/api/goals/${goal.id}/reminders`)
      .then((data) => {
        if (!active) return;
        if (Array.isArray(data?.reminders)) setReminders(data.reminders);
        else setFailed(true);
      })
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [goal.id]);

  const toggleDay = (code: DayCode) =>
    setDays((prev) => (prev.includes(code) ? prev.filter((d) => d !== code) : [...prev, code]));

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setAdded(false);
    setSaving(true);
    try {
      const ordered = DAYS.map((d) => d.code).filter((code) => days.includes(code));
      const res = await apiRequest<{ reminder: Reminder }>(`/api/goals/${goal.id}/reminders`, {
        method: "POST",
        body: { time, days: ordered },
      });
      setReminders((prev) => [...(prev ?? []), res.reminder].sort(byTime));
      setTime("");
      setDays([]);
      setAdded(true);
      onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to add the reminder.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(reminder: Reminder) {
    setError(null);
    setAdded(false);
    try {
      await apiRequest(`/api/goals/${goal.id}/reminders/${reminder.id}`, { method: "DELETE" });
      setReminders((prev) => (prev ?? []).filter((r) => r.id !== reminder.id));
      onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to delete the reminder.");
    }
  }

  return (
    <div className="border-top pt-3 mt-3">
      <h6 className="h6 mb-2">Reminders</h6>
      {error && <ErrorMessage message={error} />}
      {added && <div className="alert alert-success py-1 px-2 mb-2">Reminder added.</div>}

      {/* v1.1 §4: quiet loading and failure text (no role="status"/"alert") */}
      {failed ? (
        <p className="small text-muted mb-2">Reminders are not available right now.</p>
      ) : reminders === null ? (
        <p className="small text-muted mb-2">Loading reminders...</p>
      ) : reminders.length === 0 ? (
        <p className="small text-muted mb-2">No reminders yet.</p>
      ) : (
        <ul className="list-group list-group-flush small mb-2">
          {reminders.map((r) => (
            <li key={r.id} className="list-group-item px-0 d-flex justify-content-between align-items-center gap-2">
              <span>{`${r.time} · ${r.days.map(dayLabel).join(", ")}`}</span>
              {!archived && (
                <button
                  type="button"
                  className="btn btn-sm btn-outline-danger py-0 px-2"
                  aria-label={`Delete reminder ${r.time}`}
                  onClick={() => handleDelete(r)}
                >
                  Delete
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {!archived && (
        <form onSubmit={handleAdd}>
          <div className="d-flex flex-wrap align-items-end gap-2">
            <div>
              <label htmlFor={`reminder-time-${goal.id}`} className="form-label small mb-1">
                Reminder time
              </label>
              <input
                id={`reminder-time-${goal.id}`}
                type="time"
                className="form-control form-control-sm"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                disabled={saving}
              />
            </div>
            <fieldset className="d-flex flex-wrap gap-2 small">
              <legend className="visually-hidden">Reminder days</legend>
              {DAYS.map((d) => (
                <div className="form-check form-check-inline me-0" key={d.code}>
                  <input
                    id={`reminder-day-${goal.id}-${d.code}`}
                    type="checkbox"
                    className="form-check-input"
                    checked={days.includes(d.code)}
                    onChange={() => toggleDay(d.code)}
                    disabled={saving}
                  />
                  <label htmlFor={`reminder-day-${goal.id}-${d.code}`} className="form-check-label">
                    {d.label}
                  </label>
                </div>
              ))}
            </fieldset>
          </div>
          <div className="mt-2 text-end">
            <button type="submit" className="btn btn-sm btn-outline-primary" disabled={saving || time === "" || days.length === 0}>
              Add reminder
            </button>
            {saving && <Loading label="Saving reminder" />}
          </div>
        </form>
      )}
    </div>
  );
}
