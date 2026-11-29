import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { GoalsPage } from "../src/components/GoalsPage";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const sampleGoal = {
  id: 7,
  participantId: 2,
  templateId: 1,
  dailyTarget: 30,
  status: "ACTIVE",
  createdAt: "2026-11-10T00:00:00Z",
  template: {
    id: 1,
    name: "Reading",
    unit: "pages",
    minValue: 1,
    maxValue: 200,
    status: "PUBLISHED",
  },
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("GoalsPage goal history and streak (AC-48)", () => {
  it("TEST-UI-11: shows streak line, goal changes newest first, and day rows with their own target", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url === "/api/goals") return jsonResponse({ goals: [sampleGoal] });
      if (url === "/api/goals/7/entries") return jsonResponse({ entries: [] });
      if (url === "/api/goals/7/progress") {
        return jsonResponse({ goalId: 7, dailyTarget: 30, entriesCount: 1, achievedCount: 0, days: [] });
      }
      if (url === "/api/goals/7/history") {
        return jsonResponse({
          history: {
            goalId: 7,
            status: "ACTIVE",
            dailyTarget: 30,
            unit: "pages",
            events: [
              { type: "TARGET_REVISED", dailyTarget: 30, effectiveDate: "2026-11-13", createdAt: "2026-11-13T05:00:00Z" },
              { type: "CREATED", dailyTarget: 20, effectiveDate: "2026-11-10", createdAt: "2026-11-10T05:00:00Z" },
            ],
            days: [
              {
                entryId: 41,
                entryDate: "2026-11-13",
                value: 25,
                note: null,
                dailyTarget: 30,
                percent: 83.3,
                achieved: false,
                version: 0,
              },
            ],
            streak: { current: 0, longest: 3, asOf: "2026-11-14" },
          },
        });
      }
      return jsonResponse({ error: { code: "NOT_FOUND", message: "not found" } }, 404);
    });
    vi.stubGlobal("fetch", fetchMock);

    const user = userEvent.setup();
    render(<GoalsPage />);

    await user.click(await screen.findByRole("button", { name: "Goal history" }));

    expect(await screen.findByText("Current streak: 0 days · Longest streak: 3 days")).toBeInTheDocument();
    expect(screen.getByText("Target changed to 30 pages — 2026-11-13")).toBeInTheDocument();
    const row = screen.getByText(/target 30 pages/).closest("li")!;
    expect(row).toHaveTextContent("83.3%");
    expect(within(row).queryByText("Achieved")).not.toBeInTheDocument();
  });

  it("TEST-UI-12: shows empty message when no days logged and shows server error without breaking the card", async () => {
    let historyCalls = 0;
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url === "/api/goals") return jsonResponse({ goals: [sampleGoal] });
      if (url === "/api/goals/7/entries") return jsonResponse({ entries: [] });
      if (url === "/api/goals/7/progress") {
        return jsonResponse({ goalId: 7, dailyTarget: 30, entriesCount: 0, achievedCount: 0, days: [] });
      }
      if (url === "/api/goals/7/history") {
        historyCalls += 1;
        if (historyCalls === 1) {
          return jsonResponse({
            history: {
              goalId: 7,
              status: "ACTIVE",
              dailyTarget: 30,
              unit: "pages",
              events: [{ type: "CREATED", dailyTarget: 30, effectiveDate: "2026-11-10", createdAt: "2026-11-10T05:00:00Z" }],
              days: [],
              streak: { current: 0, longest: 0, asOf: "2026-11-14" },
            },
          });
        }
        return jsonResponse({ error: { code: "INTERNAL_ERROR", message: "History unavailable." } }, 500);
      }
      return jsonResponse({ error: { code: "NOT_FOUND", message: "not found" } }, 404);
    });
    vi.stubGlobal("fetch", fetchMock);

    const user = userEvent.setup();
    render(<GoalsPage />);

    const btn = await screen.findByRole("button", { name: "Goal history" });
    await user.click(btn);
    expect(await screen.findByText("No activity logged yet.")).toBeInTheDocument();
    expect(screen.getByText("Current streak: 0 days · Longest streak: 0 days")).toBeInTheDocument();

    await user.click(btn);
    await user.click(btn);
    expect(await screen.findByText("History unavailable.")).toBeInTheDocument();
    expect(screen.getByText("Reading")).toBeInTheDocument();
  });
});
