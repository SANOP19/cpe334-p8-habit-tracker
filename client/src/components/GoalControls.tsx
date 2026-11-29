import { useState, type FormEvent } from "react";
import { apiRequest, ApiError } from "../api";
import type { Goal } from "../types";
import { ErrorMessage } from "./ErrorMessage";
import { Loading } from "./Loading";

// F-06 Goal revision, pause and archive — docs/sprints/sprint-2/F-06-goal-lifecycle.md §4.
interface GoalControlsProps {
  goal: Goal;
  onGoalChange: (goal: Goal) => void;
  onTargetChanged: () => void;
}

export function GoalControls({ goal, onGoalChange, onTargetChanged }: GoalControlsProps) {
  const [editing, setEditing] = useState(false);
  const [target, setTarget] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (goal.status === "ARCHIVED") return null; // archived goals are read-only (BR-14)

  const parsed = Number(target);
  const saveDisabled =
    busy || target.trim() === "" || !Number.isFinite(parsed) || parsed === goal.dailyTarget;

  async function saveTarget(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await apiRequest<{ goal: Goal }>(`/api/goals/${goal.id}`, {
        method: "PATCH",
        body: { dailyTarget: parsed },
      });
      onGoalChange(res.goal);
      onTargetChanged();
      setEditing(false);
      setTarget("");
      setNotice("Target updated.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to change the target.");
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(status: Goal["status"]) {
    if (status === "ARCHIVED" && !window.confirm("Archive this goal? It cannot be resumed.")) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await apiRequest<{ goal: Goal }>(`/api/goals/${goal.id}/status`, {
        method: "PATCH",
        body: { status },
      });
      onGoalChange(res.goal);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to change the goal.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mb-3">
      {error && <ErrorMessage message={error} />}
      {notice && (
        <div className="alert alert-success py-1 px-2 mb-2" role="status">
          {notice}
        </div>
      )}
      {editing ? (
        <form onSubmit={saveTarget} className="p-2 bg-light rounded border">
          <label htmlFor={`target-${goal.id}`} className="form-label small mb-1" style={{ overflowWrap: "anywhere" }}>
            New daily target ({goal.template.unit})
          </label>
          <input
            id={`target-${goal.id}`}
            type="number"
            step="any"
            className="form-control form-control-sm"
            placeholder={`${goal.template.minValue} - ${goal.template.maxValue}`}
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            disabled={busy}
          />
          <div className="mt-2 d-flex justify-content-end align-items-center gap-2">
            {busy && <Loading label="Saving target" />}
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={() => {
                setEditing(false);
                setError(null);
              }}
              disabled={busy}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-sm btn-primary" disabled={saveDisabled}>
              Save target
            </button>
          </div>
        </form>
      ) : (
        <div className="d-flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-sm btn-outline-primary"
            onClick={() => {
              setEditing(true);
              setTarget("");
              setNotice(null);
              setError(null);
            }}
            disabled={busy}
          >
            Change target
          </button>
          {goal.status === "ACTIVE" && (
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => changeStatus("PAUSED")} disabled={busy}>
              Pause
            </button>
          )}
          {goal.status === "PAUSED" && (
            <button type="button" className="btn btn-sm btn-outline-success" onClick={() => changeStatus("ACTIVE")} disabled={busy}>
              Resume
            </button>
          )}
          <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => changeStatus("ARCHIVED")} disabled={busy}>
            Archive
          </button>
          {busy && <Loading label="Saving" />}
        </div>
      )}
    </div>
  );
}
