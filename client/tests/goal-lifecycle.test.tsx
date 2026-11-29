import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { GoalsPage } from "../src/components/GoalsPage";

// F-06 Goal revision, pause and archive (UI) — docs/sprints/sprint-2/F-06-goal-lifecycle.md §4, §6 (TEST-UI-09, TEST-UI-10).

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const baseGoal = {
  id: 7,
  templateId: 1,
  dailyTarget: 20,
  status: "ACTIVE",
  createdAt: "2026-11-10T05:00:00Z",
  template: { id: 1, name: "Read", unit: "pages", minValue: 10, maxValue: 50 },
};

const emptyProgress = {
  progress: { goalId: 7, dailyTarget: 20, unit: "pages", entriesCount: 0, achievedCount: 0, days: [] },
};

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("F-06 goal controls on the Goals page", () => {
  it("TEST-UI-09 (AC-40, AC-41): Change target sends PATCH, shows the new target, refreshes progress and keeps a rejected value", async () => {
    const user = userEvent.setup();
    let progressCalls = 0;
    const patchBodies: unknown[] = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();
      const method = init?.method ?? "GET";
      if (url === "/api/goals" && method === "GET") return jsonResponse({ goals: [baseGoal] });
      if (url === "/api/goals/7/entries" && method === "GET") return jsonResponse({ entries: [] });
      if (url === "/api/goals/7/progress" && method === "GET") {
        progressCalls += 1;
        return jsonResponse(emptyProgress);
      }
      if (url === "/api/goals/7" && method === "PATCH") {
        const body = JSON.parse(String(init?.body));
        patchBodies.push(body);
        if (body.dailyTarget === 15) return jsonResponse({ goal: { ...baseGoal, dailyTarget: 15 } });
        return jsonResponse(
          {
            error: {
              code: "TARGET_OUT_OF_RANGE",
              message: "Daily target must be greater than 0 and between 10 and 50 pages.",
            },
          },
          422,
        );
      }
      return jsonResponse({ error: { code: "NOT_FOUND", message: "not found" } }, 404);
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<GoalsPage />);
    await user.click(await screen.findByRole("button", { name: "Change target" }));

    const input = screen.getByLabelText("New daily target (pages)");
    const save = screen.getByRole("button", { name: "Save target" });
    expect(save).toBeDisabled(); // empty
    await user.type(input, "20");
    expect(save).toBeDisabled(); // same as the current target
    await user.clear(input);
    await user.type(input, "15");
    expect(save).toBeEnabled();
    const callsBefore = progressCalls;
    await user.click(save);

    expect(await screen.findByText("Target updated.")).toBeInTheDocument();
    expect(patchBodies[0]).toEqual({ dailyTarget: 15 });
    expect(screen.getByText("Daily target: 15 pages")).toBeInTheDocument();
    await waitFor(() => expect(progressCalls).toBeGreaterThan(callsBefore));

    await user.click(screen.getByRole("button", { name: "Change target" }));
    const again = screen.getByLabelText("New daily target (pages)");
    await user.clear(again);
    await user.type(again, "60");
    await user.click(screen.getByRole("button", { name: "Save target" }));
    expect(
      await screen.findByText("Daily target must be greater than 0 and between 10 and 50 pages."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("New daily target (pages)")).toHaveValue(60);
    expect(patchBodies[1]).toEqual({ dailyTarget: 60 });
  });

  it("TEST-UI-10 (AC-42, AC-44): Pause hides logging and editing, Resume brings them back, Archive asks first", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-14T05:00:00Z"));
    const user = userEvent.setup();
    const statusBodies: unknown[] = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();
      const method = init?.method ?? "GET";
      if (url === "/api/goals" && method === "GET") return jsonResponse({ goals: [baseGoal] });
      if (url === "/api/goals/7/entries" && method === "GET") {
        return jsonResponse({
          entries: [
            {
              id: 201,
              goalId: 7,
              entryDate: "2026-11-14",
              value: 15,
              note: null,
              createdAt: "2026-11-14T01:00:00Z",
              updatedAt: null,
              version: 0,
            },
          ],
        });
      }
      if (url === "/api/goals/7/progress" && method === "GET") return jsonResponse(emptyProgress);
      if (url === "/api/goals/7/status" && method === "PATCH") {
        const body = JSON.parse(String(init?.body));
        statusBodies.push(body);
        return jsonResponse({ goal: { ...baseGoal, status: body.status } });
      }
      return jsonResponse({ error: { code: "NOT_FOUND", message: "not found" } }, 404);
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<GoalsPage />);
    expect(await screen.findByRole("button", { name: "Edit entry 2026-11-14" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save entry" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Pause" }));
    expect(await screen.findByText("This goal is paused. Resume it to record activity.")).toBeInTheDocument();
    expect(statusBodies[0]).toEqual({ status: "PAUSED" });
    expect(screen.getByText("PAUSED")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save entry" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit entry 2026-11-14" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Resume" }));
    expect(await screen.findByRole("button", { name: "Save entry" })).toBeInTheDocument();
    expect(statusBodies[1]).toEqual({ status: "ACTIVE" });
    expect(screen.getByRole("button", { name: "Edit entry 2026-11-14" })).toBeInTheDocument();

    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
    await user.click(screen.getByRole("button", { name: "Archive" }));
    expect(confirmSpy).toHaveBeenCalledWith("Archive this goal? It cannot be resumed.");
    expect(statusBodies).toHaveLength(2); // cancelled: nothing sent

    await user.click(screen.getByRole("button", { name: "Archive" }));
    expect(await screen.findByText("This goal is archived.")).toBeInTheDocument();
    expect(statusBodies[2]).toEqual({ status: "ARCHIVED" });
    expect(screen.queryByRole("button", { name: "Save entry" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Change target" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Pause" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Resume" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Archive" })).not.toBeInTheDocument();
  });
});
