import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { GoalsPage } from "../src/components/GoalsPage";

// F-08 Summary card on the Goals page — docs/sprints/sprint-2/F-08-summaries.md v1.1 §4, §6 (TEST-UI-13, TEST-UI-14).

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

const weekSummary = {
  summary: {
    period: "week",
    start: "2026-11-09",
    end: "2026-11-15",
    goals: [
      { goalId: 8, templateName: "Walking", unit: "km", status: "ARCHIVED", activeDays: 2, loggedDays: 1, achievedDays: 1, completionRate: 50, totalValue: 5 },
      { goalId: 7, templateName: "Reading", unit: "pages", status: "ACTIVE", activeDays: 3, loggedDays: 3, achievedDays: 2, completionRate: 66.6, totalValue: 55 },
    ],
    overall: { activeDays: 5, achievedDays: 3, completionRate: 60 },
  },
};

const monthSummary = (start: string, end: string) => ({
  summary: { ...weekSummary.summary, period: "month", start, end },
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("F-08 Summary card", () => {
  it("TEST-UI-13 (AC-53): shows the week of today, switches to Month and moves to the previous month", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-14T05:00:00Z")); // 12:00 in Asia/Bangkok
    const user = userEvent.setup();
    const summaryUrls: string[] = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url === "/api/goals") return jsonResponse({ goals: [] });
      if (url.startsWith("/api/summaries?")) {
        summaryUrls.push(url);
        if (url.includes("period=month") && url.includes("date=2026-10-01")) return jsonResponse(monthSummary("2026-10-01", "2026-10-31"));
        if (url.includes("period=month")) return jsonResponse(monthSummary("2026-11-01", "2026-11-30"));
        return jsonResponse(weekSummary);
      }
      return jsonResponse({ error: { code: "NOT_FOUND", message: "not found" } }, 404);
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<GoalsPage />);

    expect(await screen.findByText("2026-11-09 – 2026-11-15")).toBeInTheDocument();
    expect(summaryUrls[0]).toBe("/api/summaries?period=week&date=2026-11-14");
    expect(screen.getByText("achieved 2 of 3 days")).toBeInTheDocument();
    expect(screen.getByText("66.6%")).toBeInTheDocument();
    expect(screen.getByText("55 pages")).toBeInTheDocument();
    expect(screen.getByText("Overall: 3 of 5 active days achieved (60%)")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Month" }));
    expect(await screen.findByText("November 2026")).toBeInTheDocument();
    expect(summaryUrls).toContain("/api/summaries?period=month&date=2026-11-14");

    await user.click(screen.getByRole("button", { name: "Previous" }));
    expect(await screen.findByText("October 2026")).toBeInTheDocument();
    expect(summaryUrls[summaryUrls.length - 1]).toBe("/api/summaries?period=month&date=2026-10-01");
  });

  it("TEST-UI-14 (AC-53, NFR-07): empty period and server error states", async () => {
    let fail = false;
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url === "/api/goals") return jsonResponse({ goals: [] });
      if (url.startsWith("/api/summaries?")) {
        if (fail) return jsonResponse({ error: { code: "INTERNAL_ERROR", message: "Something went wrong. Please try again." } }, 500);
        return jsonResponse({
          summary: { period: "week", start: "2026-11-09", end: "2026-11-15", goals: [], overall: { activeDays: 0, achievedDays: 0, completionRate: null } },
        });
      }
      return jsonResponse({ error: { code: "NOT_FOUND", message: "not found" } }, 404);
    });
    vi.stubGlobal("fetch", fetchMock);

    const first = render(<GoalsPage />);
    expect(await screen.findByText("No goals in this period.")).toBeInTheDocument();
    first.unmount();

    fail = true;
    render(<GoalsPage />);
    // v1.1: a quiet note, not an alert, so the Goals page keeps only its own alert elements
    await waitFor(() => expect(screen.getByText("The summary is not available right now.")).toBeInTheDocument());
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
