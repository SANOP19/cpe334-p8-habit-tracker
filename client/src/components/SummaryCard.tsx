import { useEffect, useState } from "react";
import { apiRequest } from "../api";
import { bangkokDate } from "../dates";
import { EmptyState } from "./EmptyState";

// F-08 Summary card on the Goals page — docs/sprints/sprint-2/F-08-summaries.md v1.1 §4 (FR-13).
type Period = "week" | "month";

interface SummaryRow {
  goalId: number;
  templateName: string;
  unit: string;
  status: string;
  activeDays: number;
  loggedDays: number;
  achievedDays: number;
  completionRate: number | null;
  totalValue: number;
}

interface Summary {
  period: Period;
  start: string;
  end: string;
  goals: SummaryRow[];
  overall: { activeDays: number; achievedDays: number; completionRate: number | null };
}

const toDate = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
const toDay = (date: Date) => date.toISOString().slice(0, 10);

function shift(period: Period, day: string, step: 1 | -1): string {
  const date = toDate(day);
  if (period === "week") {
    date.setUTCDate(date.getUTCDate() + 7 * step);
    return toDay(date);
  }
  return toDay(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + step, 1)));
}

const monthLabel = (day: string) =>
  new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(toDate(day));

const rate = (value: number | null) => (value === null ? "—" : `${value}%`);

export function SummaryCard() {
  const [period, setPeriod] = useState<Period>("week");
  const [day, setDay] = useState(() => bangkokDate());
  const [summary, setSummary] = useState<Summary | null>(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFailed(false);
    apiRequest<{ summary: Summary }>(`/api/summaries?period=${period}&date=${day}`)
      .then((data) => active && setSummary(data.summary))
      .catch(() => active && setFailed(true))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [period, day]);

  const label = summary ? (summary.period === "week" ? `${summary.start} – ${summary.end}` : monthLabel(summary.start)) : "";

  return (
    // A section, not a Bootstrap .card: existing tests select goal cards with ".card" + the activity name, and the
    // summary rows repeat those names and status badges (TEST-27 in CI, review of PR #124).
    <section className="border rounded mb-4" aria-labelledby="summary-heading">
      <div className="p-3">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
          <h2 id="summary-heading" className="h5 mb-0">Summary</h2>
          <div className="btn-group btn-group-sm" role="group" aria-label="Summary period">
            <button
              type="button"
              className={`btn ${period === "week" ? "btn-primary" : "btn-outline-primary"}`}
              aria-pressed={period === "week"}
              onClick={() => setPeriod("week")}
            >
              Week
            </button>
            <button
              type="button"
              className={`btn ${period === "month" ? "btn-primary" : "btn-outline-primary"}`}
              aria-pressed={period === "month"}
              onClick={() => setPeriod("month")}
            >
              Month
            </button>
          </div>
        </div>
        <div className="d-flex align-items-center gap-2 mb-3">
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setDay((d) => shift(period, d, -1))}>
            Previous
          </button>
          <span className="small fw-semibold">{label}</span>
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setDay((d) => shift(period, d, 1))}>
            Next
          </button>
        </div>

        {/* v1.1 §4: quiet loading and failure text (no role="status"/"alert"), like the F-05 progress note */}
        {loading ? (
          <p className="small text-muted mb-0">Loading summary...</p>
        ) : failed ? (
          <p className="small text-muted mb-0">The summary is not available right now.</p>
        ) : !summary || summary.goals.length === 0 ? (
          <EmptyState message="No goals in this period." />
        ) : (
          <>
            <ul className="list-group list-group-flush small mb-2">
              {summary.goals.map((row) => (
                <li key={row.goalId} className="list-group-item px-0 d-flex flex-wrap justify-content-between gap-2">
                  <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>
                    <span>{row.templateName}</span>
                    <span className="badge text-bg-light border ms-2">{row.status}</span>
                  </span>
                  <span className="d-flex flex-wrap gap-3">
                    <span>{`achieved ${row.achievedDays} of ${row.activeDays} days`}</span>
                    <span>{rate(row.completionRate)}</span>
                    <span style={{ overflowWrap: "anywhere" }}>{`${row.totalValue} ${row.unit}`}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="small mb-0">
              {`Overall: ${summary.overall.achievedDays} of ${summary.overall.activeDays} active days achieved (${rate(summary.overall.completionRate)})`}
            </p>
          </>
        )}
      </div>
    </section>
  );
}
