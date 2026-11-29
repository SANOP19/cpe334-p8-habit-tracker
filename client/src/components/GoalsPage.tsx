import { useEffect, useState, type FormEvent } from "react";
import { apiRequest, ApiError } from "../api";
import type { Goal, ActivityEntry, EntryRevision, GoalProgress } from "../types";
import { EmptyState } from "./EmptyState";
import { ErrorMessage } from "./ErrorMessage";
import { Loading } from "./Loading";
import { bangkokDate, bangkokDateTime } from "../dates";
import { GoalControls } from "./GoalControls";
import { SummaryCard } from "./SummaryCard";
import { GoalHistory } from "./GoalHistory";
import { GoalReminders } from "./GoalReminders";
import { TodaySchedule } from "./TodaySchedule";

// F-03 Goal setting & F-04 Daily activity logging — docs/sprints/sprint-1/F-04-logging.md

interface GoalCardProps {
  goal: Goal;
  onGoalChange: (goal: Goal) => void;
  onRemindersChanged: () => void;
}

function GoalCard({ goal, onGoalChange, onRemindersChanged }: GoalCardProps) {
  const [entries, setEntries] = useState<ActivityEntry[]>([]);
  const [loadingEntries, setLoadingEntries] = useState(true);
  const [entryDate, setEntryDate] = useState(() => bangkokDate());
  const [value, setValue] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  // F-05: progress from the server (authoritative calculation); undefined = loading, null = unavailable
  const [progress, setProgress] = useState<GoalProgress | null | undefined>(undefined);
  const [progressVersion, setProgressVersion] = useState(0);
  // F-04 CR #99: entry correction & revision history state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValue, setEditValue] = useState("");
  const [editNote, setEditNote] = useState("");
  const [editReason, setEditReason] = useState("");
  const [updating, setUpdating] = useState(false);
  const [rowNotice, setRowNotice] = useState<Record<number, { type: "success" | "error"; message: string }>>({});
  const [openHistory, setOpenHistory] = useState<Record<number, boolean>>({});
  const [revisionsByEntry, setRevisionsByEntry] = useState<Record<number, EntryRevision[]>>({});
  const [loadingHistory, setLoadingHistory] = useState<Record<number, boolean>>({});
  const [historyError, setHistoryError] = useState<Record<number, string>>({});

  useEffect(() => {
    let active = true;
    apiRequest<{ progress?: GoalProgress }>(`/api/goals/${goal.id}/progress`)
      .then((data) => {
        if (active) setProgress(data?.progress && Array.isArray(data.progress.days) ? data.progress : null);
      })
      .catch(() => {
        if (active) setProgress(null);
      });
    return () => {
      active = false;
    };
  }, [goal.id, progressVersion]);

  useEffect(() => {
    let active = true;
    apiRequest<{ entries: ActivityEntry[] }>(`/api/goals/${goal.id}/entries`)
      .then((data) => {
        if (active && Array.isArray(data?.entries)) {
          setEntries(data.entries);
        }
      })
      .catch(() => {
        // Non-blocking error: goal details are still visible
      })
      .finally(() => {
        if (active) setLoadingEntries(false);
      });
    return () => {
      active = false;
    };
  }, [goal.id]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaveError(null);
    setSaveSuccess(false);

    const numValue = Number(value);
    if (!value || isNaN(numValue)) {
      setSaveError("Please enter a valid amount.");
      return;
    }

    setSaving(true);
    try {
      const res = await apiRequest<{ entry: ActivityEntry }>(`/api/goals/${goal.id}/entries`, {
        method: "POST",
        body: {
          entryDate,
          value: numValue,
          note: note.trim() || undefined,
        },
      });

      setSaveSuccess(true);
      setValue("");
      setNote("");
      // F-04 §4: the history stays ordered newest date first, as the server returns it (Lab 6 KI-6, #64)
      setEntries((prev) =>
        [res.entry, ...prev.filter((item) => item.entryDate !== res.entry.entryDate)].sort((a, b) =>
          b.entryDate.localeCompare(a.entryDate),
        ),
      );
      setProgressVersion((v) => v + 1);
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : "Failed to record activity.");
    } finally {
      setSaving(false);
    }
  }

  function startEdit(entry: ActivityEntry) {
    setEditingId(entry.id);
    setEditValue(String(entry.value));
    setEditNote(entry.note ?? "");
    setEditReason("");
    setRowNotice((prev) => {
      const next = { ...prev };
      delete next[entry.id];
      return next;
    });
  }

  async function handleEditSubmit(e: FormEvent, entry: ActivityEntry) {
    e.preventDefault();
    setUpdating(true);
    try {
      const res = await apiRequest<{ entry: ActivityEntry; revision: EntryRevision }>(
        `/api/goals/${goal.id}/entries/${entry.id}`,
        {
          method: "PATCH",
          body: {
            value: Number(editValue),
            note: editNote,
            reason: editReason.trim(),
            version: entry.version ?? 0,
          },
        },
      );
      setEntries((prev) => prev.map((item) => (item.id === entry.id ? res.entry : item)));
      setEditingId(null);
      setRowNotice((prev) => ({ ...prev, [entry.id]: { type: "success", message: "Entry updated." } }));
      setProgressVersion((v) => v + 1);
      setRevisionsByEntry((prev) =>
        prev[entry.id] ? { ...prev, [entry.id]: [res.revision, ...prev[entry.id]] } : prev,
      );
    } catch (err) {
      if (err instanceof ApiError && err.code === "STALE_ENTRY") {
        setRowNotice((prev) => ({ ...prev, [entry.id]: { type: "error", message: err.message } }));
        setEditingId(null);
        try {
          const refreshed = await apiRequest<{ entries: ActivityEntry[] }>(`/api/goals/${goal.id}/entries`);
          setEntries(refreshed.entries);
        } catch {
          // Keep existing entries if reload fails
        }
        // The entry changed elsewhere, so its percent and Achieved badge must be reloaded too (#105, O-L7-1)
        setProgressVersion((v) => v + 1);
      } else {
        const message = err instanceof ApiError ? err.message : "Failed to update entry.";
        setRowNotice((prev) => ({ ...prev, [entry.id]: { type: "error", message } }));
      }
    } finally {
      setUpdating(false);
    }
  }

  async function toggleHistory(entry: ActivityEntry) {
    const nextOpen = !openHistory[entry.id];
    setOpenHistory((prev) => ({ ...prev, [entry.id]: nextOpen }));
    if (!nextOpen) return;

    setLoadingHistory((prev) => ({ ...prev, [entry.id]: true }));
    setHistoryError((prev) => {
      const next = { ...prev };
      delete next[entry.id];
      return next;
    });
    try {
      const res = await apiRequest<{ revisions: EntryRevision[] }>(
        `/api/goals/${goal.id}/entries/${entry.id}/revisions`,
      );
      setRevisionsByEntry((prev) => ({ ...prev, [entry.id]: res.revisions }));
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Failed to load history.";
      setHistoryError((prev) => ({ ...prev, [entry.id]: message }));
    } finally {
      setLoadingHistory((prev) => ({ ...prev, [entry.id]: false }));
    }
  }

  const progressByDate = new Map((progress?.days ?? []).map((d) => [d.entryDate, d]));
  const todayStr = bangkokDate();
  const minDateStr = bangkokDate(6);
  // F-06 BR-15: only an ACTIVE goal takes new entries and corrections
  const isActive = (goal.status ?? "ACTIVE") === "ACTIVE";

  return (
    <div className="card h-100">
      <div className="card-body">
        <div className="d-flex justify-content-between align-items-start mb-2">
          <h5 className="card-title mb-0" style={{ minWidth: 0, overflowWrap: "anywhere" }}>{goal.template.name}</h5>
          <span className="badge text-bg-primary flex-shrink-0 ms-2">{goal.status}</span>
        </div>
        <p className="card-text mb-3" style={{ overflowWrap: "anywhere" }}>
          Daily target: {goal.dailyTarget} {goal.template.unit}
        </p>

        <GoalControls goal={goal} onGoalChange={onGoalChange} onTargetChanged={() => setProgressVersion((v) => v + 1)} />
        <GoalHistory goalId={goal.id} />

        <div className="border-top pt-3 mt-3">
          {goal.status === "PAUSED" && (
            <p className="small text-muted mb-3">This goal is paused. Resume it to record activity.</p>
          )}
          {goal.status === "ARCHIVED" && <p className="small text-muted mb-3">This goal is archived.</p>}
          {isActive && (
          <>
          <h6 className="h6 mb-2">Log activity</h6>
          {saveError && <ErrorMessage message={saveError} />}
          {saveSuccess && <div className="alert alert-success py-1 px-2 mb-2">Entry saved.</div>}

          <form onSubmit={handleSave} className="mb-3">
            <div className="row g-2">
              <div className="col-sm-4">
                <label htmlFor={`date-${goal.id}`} className="form-label small mb-1">
                  Date
                </label>
                <input
                  id={`date-${goal.id}`}
                  type="date"
                  className="form-control form-control-sm"
                  aria-label="Date"
                  value={entryDate}
                  min={minDateStr}
                  max={todayStr}
                  onChange={(e) => setEntryDate(e.target.value)}
                  disabled={saving}
                  required
                />
              </div>
              <div className="col-sm-4">
                <label htmlFor={`amount-${goal.id}`} className="form-label small mb-1" style={{ overflowWrap: "anywhere" }}>
                  Amount ({goal.template.unit})
                </label>
                <input
                  id={`amount-${goal.id}`}
                  type="number"
                  step="any"
                  className="form-control form-control-sm"
                  aria-label={`Amount (${goal.template.unit})`}
                  placeholder={`${goal.template.minValue} - ${goal.template.maxValue}`}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  disabled={saving}
                  required
                />
              </div>
              <div className="col-sm-4">
                <label htmlFor={`note-${goal.id}`} className="form-label small mb-1">
                  Note (optional)
                </label>
                <input
                  id={`note-${goal.id}`}
                  type="text"
                  className="form-control form-control-sm"
                  aria-label="Note (optional)"
                  placeholder="Optional note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  disabled={saving}
                  maxLength={500}
                />
              </div>
            </div>
            <div className="mt-2 text-end">
              <button type="submit" className="btn btn-sm btn-primary" disabled={saving}>
                Save entry
              </button>
              {/* F-04 §4: disabled while submitting and shows the shared Loading state (Lab 6 KI-7, #65) */}
              {saving && <Loading label="Saving entry" />}
            </div>
          </form>
          </>
          )}

          <h6 className="h6 mb-2">Logged entries</h6>
          {progress && (
            <p className="small mb-2">
              Achieved {progress.achievedCount} of {progress.entriesCount} logged days
            </p>
          )}
          {progress === null && <p className="small text-muted mb-2">Progress is not available right now.</p>}
          {loadingEntries ? (
            <div className="text-muted small">Loading entries...</div>
          ) : entries.length === 0 ? (
            <div className="text-muted small">No entries logged yet.</div>
          ) : (
            <ul className="list-group list-group-flush small">
              {entries.map((entry) => {
                const isEditing = editingId === entry.id;
                const version = entry.version ?? 0;
                const notice = rowNotice[entry.id];
                const parsedEditValue = Number(editValue);
                const invalidValue = editValue.trim() === "" || !Number.isFinite(parsedEditValue);
                const sameValue = !invalidValue && parsedEditValue === entry.value;
                const sameNote = editNote === (entry.note ?? "");
                const saveDisabled = updating || invalidValue || editReason.trim().length === 0 || (sameValue && sameNote);
                const isHistoryOpen = Boolean(openHistory[entry.id]);
                const revisions = revisionsByEntry[entry.id] ?? [];

                return (
                  <li key={entry.id} className="list-group-item px-0 py-2">
                    <div className="d-flex justify-content-between align-items-start gap-2 flex-wrap">
                      {/* Long notes (up to 500 characters, even without spaces) wrap inside the card (Lab 6 KI-9, #75) */}
                      <div className="me-2" style={{ minWidth: 0, overflowWrap: "anywhere" }}>
                        <span className="badge text-bg-light border me-2">{entry.entryDate}</span>
                        <span>{`${entry.value} ${goal.template.unit}`}</span>
                        {version > 0 && <span className="badge text-bg-secondary ms-2">Edited</span>}
                        {entry.note && <span className="text-muted ms-2">{entry.note}</span>}
                      </div>
                      <div className="d-flex align-items-center gap-2 flex-shrink-0 flex-wrap">
                        {progressByDate.has(entry.entryDate) && (
                          <>
                            <span>{progressByDate.get(entry.entryDate)!.percent}%</span>
                            {progressByDate.get(entry.entryDate)!.achieved && (
                              <span className="badge text-bg-success">Achieved</span>
                            )}
                          </>
                        )}
                        {isActive && entry.entryDate >= minDateStr && (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary py-0 px-2"
                            aria-label={`Edit entry ${entry.entryDate}`}
                            onClick={() => startEdit(entry)}
                            disabled={updating}
                          >
                            Edit
                          </button>
                        )}
                        {version > 0 && (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary py-0 px-2"
                            aria-label={`History ${entry.entryDate}`}
                            onClick={() => toggleHistory(entry)}
                          >
                            History
                          </button>
                        )}
                      </div>
                    </div>

                    {notice?.type === "success" && (
                      <div className="alert alert-success py-1 px-2 small mt-2 mb-0" role="status">
                        {notice.message}
                      </div>
                    )}
                    {notice?.type === "error" && (
                      <div className="mt-2">
                        <ErrorMessage message={notice.message} />
                      </div>
                    )}

                    {isEditing && (
                      <form onSubmit={(e) => handleEditSubmit(e, entry)} className="mt-2 p-2 bg-light rounded border">
                        <div className="row g-2">
                          <div className="col-sm-4">
                            <label htmlFor={`edit-value-${entry.id}`} className="form-label small mb-1">
                              {`Corrected amount (${goal.template.unit})`}
                            </label>
                            <input
                              id={`edit-value-${entry.id}`}
                              type="number"
                              step="any"
                              required
                              placeholder={`${goal.template.minValue} - ${goal.template.maxValue}`}
                              className="form-control form-control-sm"
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              disabled={updating}
                            />
                          </div>
                          <div className="col-sm-4">
                            <label htmlFor={`edit-note-${entry.id}`} className="form-label small mb-1">
                              Corrected note
                            </label>
                            <input
                              id={`edit-note-${entry.id}`}
                              type="text"
                              maxLength={500}
                              className="form-control form-control-sm"
                              value={editNote}
                              onChange={(e) => setEditNote(e.target.value)}
                              disabled={updating}
                            />
                          </div>
                          <div className="col-sm-4">
                            <label htmlFor={`edit-reason-${entry.id}`} className="form-label small mb-1">
                              Reason for correction
                            </label>
                            <input
                              id={`edit-reason-${entry.id}`}
                              type="text"
                              maxLength={200}
                              className="form-control form-control-sm"
                              value={editReason}
                              onChange={(e) => setEditReason(e.target.value)}
                              disabled={updating}
                            />
                          </div>
                        </div>
                        <div className="mt-2 d-flex justify-content-end align-items-center gap-2">
                          {updating && <Loading label="Saving correction" />}
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary"
                            onClick={() => setEditingId(null)}
                            disabled={updating}
                          >
                            Cancel
                          </button>
                          <button type="submit" className="btn btn-sm btn-primary" disabled={saveDisabled}>
                            Save correction
                          </button>
                        </div>
                      </form>
                    )}

                    {isHistoryOpen && (
                      <div className="mt-2 ps-2 border-start">
                        {loadingHistory[entry.id] ? (
                          <div className="text-muted small">Loading history...</div>
                        ) : historyError[entry.id] ? (
                          <ErrorMessage message={historyError[entry.id]} />
                        ) : (
                          <ul className="list-unstyled small text-muted mb-0">
                            {revisions.map((rev) => {
                              const noteChanged = (rev.previousNote ?? "") !== (rev.newNote ?? "");
                              const notePart = noteChanged
                                ? ` · note: "${rev.previousNote ?? ""}" → "${rev.newNote ?? ""}"`
                                : "";
                              return (
                                <li key={rev.id} style={{ overflowWrap: "anywhere" }}>
                                  {`${bangkokDateTime(rev.changedAt)} · ${rev.previousValue} → ${rev.newValue} ${goal.template.unit}${notePart} · ${rev.reason}`}
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* F-09 v1.1: after Logged entries, so the card's first list item stays the first entry */}
        <GoalReminders goal={goal} onChanged={onRemindersChanged} />
      </div>
    </div>
  );
}

export function GoalsPage() {
  const [goals, setGoals] = useState<Goal[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  // F-09: Today's schedule is requested again after a reminder is added or deleted
  const [scheduleVersion, setScheduleVersion] = useState(0);

  useEffect(() => {
    let active = true;
    apiRequest<{ goals: Goal[] }>("/api/goals")
      .then(({ goals }) => active && setGoals(goals))
      .catch((err) => active && setError(err instanceof ApiError ? err.message : "Failed to load goals."));
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <div>
        <h1 className="h4 mb-4">My Goals</h1>
        <ErrorMessage message={error} />
      </div>
    );
  }

  if (goals === null) return <Loading label="Loading goals" />;

  // F-06: a changed goal replaces its card; archived goals are listed after active and paused ones.
  const replaceGoal = (updated: Goal) =>
    setGoals((prev) => (prev ?? []).map((g) => (g.id === updated.id ? { ...g, ...updated } : g)));
  const current = goals.filter((g) => g.status !== "ARCHIVED");
  const archived = goals.filter((g) => g.status === "ARCHIVED");
  const renderCards = (list: Goal[]) => (
    <div className="row g-3">
      {list.map((g) => (
        <div className="col-md-6" key={g.id}>
          <GoalCard goal={g} onGoalChange={replaceGoal} onRemindersChanged={() => setScheduleVersion((v) => v + 1)} />
        </div>
      ))}
    </div>
  );

  return (
    <div>
      <h1 className="h4 mb-4">My Goals</h1>
      {/* F-08 v1.1: weekly / monthly summary card at the top of the Goals page */}
      <SummaryCard />
      {/* F-09 v1.1: Today's schedule below the Summary card (in-app only, nothing is sent) */}
      <TodaySchedule version={scheduleVersion} />
      {goals.length === 0 ? (
        <EmptyState message="No goals yet. Choose a template on the Templates page to set one." />
      ) : (
        <>
          {renderCards(current)}
          {archived.length > 0 && (
            <>
              <h2 className="h5 mt-4 mb-3">Archived goals</h2>
              {renderCards(archived)}
            </>
          )}
        </>
      )}
    </div>
  );
}
