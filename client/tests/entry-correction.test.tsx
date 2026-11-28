import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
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
  dailyTarget: 20,
  createdAt: "2026-11-01T00:00:00Z",
  template: {
    id: 1,
    name: "Read",
    unit: "pages",
    minValue: 1,
    maxValue: 200,
    status: "PUBLISHED",
  },
};

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("GoalsPage entry correction (AC-39)", () => {
  it("TEST-39a: shows Edit button only for entries within the 7-day correction window", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-14T05:00:00Z"));

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url === "/api/goals") return jsonResponse({ goals: [sampleGoal] });
      if (url === "/api/goals/7/entries") {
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
            {
              id: 202,
              goalId: 7,
              entryDate: "2026-11-07",
              value: 10,
              note: null,
              createdAt: "2026-11-07T01:00:00Z",
              updatedAt: null,
              version: 0,
            },
          ],
        });
      }
      if (url === "/api/goals/7/progress") {
        return jsonResponse({
          goalId: 7,
          dailyTarget: 20,
          entriesCount: 2,
          achievedCount: 0,
          days: [],
        });
      }
      return jsonResponse({ error: { code: "NOT_FOUND", message: "not found" } }, 404);
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<GoalsPage />);

    expect(await screen.findByRole("button", { name: "Edit entry 2026-11-14" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit entry 2026-11-07" })).not.toBeInTheDocument();
  });

  it("TEST-39b: validates edit form, sends PATCH, updates row, shows Edited badge, and refreshes progress", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-14T05:00:00Z"));

    let progressCalls = 0;
    let patchBody: Record<string, unknown> | null = null;
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();
      const method = init?.method ?? "GET";
      if (url === "/api/goals" && method === "GET") return jsonResponse({ goals: [sampleGoal] });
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
      if (url === "/api/goals/7/progress" && method === "GET") {
        progressCalls += 1;
        return jsonResponse({
          goalId: 7,
          dailyTarget: 20,
          entriesCount: 1,
          achievedCount: progressCalls > 1 ? 1 : 0,
          days: [
            {
              entryDate: "2026-11-14",
              value: progressCalls > 1 ? 25 : 15,
              percent: progressCalls > 1 ? 100 : 75,
              achieved: progressCalls > 1,
            },
          ],
        });
      }
      if (url === "/api/goals/7/entries/201" && method === "PATCH") {
        patchBody = JSON.parse(String(init?.body ?? "{}"));
        return jsonResponse({
          entry: {
            id: 201,
            goalId: 7,
            entryDate: "2026-11-14",
            value: 25,
            note: null,
            createdAt: "2026-11-14T01:00:00Z",
            updatedAt: "2026-11-14T05:00:00Z",
            version: 1,
          },
          revision: {
            id: 1,
            changedAt: "2026-11-14T05:00:00Z",
            previousValue: 15,
            newValue: 25,
            previousNote: null,
            newNote: null,
            reason: "typo",
          },
        });
      }
      return jsonResponse({ error: { code: "NOT_FOUND", message: "not found" } }, 404);
    });
    vi.stubGlobal("fetch", fetchMock);

    const user = userEvent.setup();
    render(<GoalsPage />);

    await user.click(await screen.findByRole("button", { name: "Edit entry 2026-11-14" }));

    const saveBtn = screen.getByRole("button", { name: "Save correction" });
    expect(saveBtn).toBeDisabled();

    await user.type(screen.getByLabelText("Reason for correction"), "typo");
    expect(saveBtn).toBeDisabled();

    const amountInput = screen.getByLabelText("Corrected amount (pages)");
    await user.clear(amountInput);
    expect(saveBtn).toBeDisabled();
    await user.type(amountInput, "25");
    expect(saveBtn).toBeEnabled();

    await user.click(saveBtn);

    expect(await screen.findByText("Entry updated.")).toBeInTheDocument();
    expect(patchBody).toMatchObject({ value: 25, reason: "typo", version: 0 });
    expect(screen.getByText("25 pages")).toBeInTheDocument();
    expect(screen.getByText("Edited")).toBeInTheDocument();
    await waitFor(() => expect(progressCalls).toBe(2));
  });

  it("TEST-39c: shows 422 server error message and keeps typed inputs", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-14T05:00:00Z"));

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();
      const method = init?.method ?? "GET";
      if (url === "/api/goals") return jsonResponse({ goals: [sampleGoal] });
      if (url === "/api/goals/7/entries") {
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
      if (url === "/api/goals/7/progress") {
        return jsonResponse({ goalId: 7, dailyTarget: 20, entriesCount: 1, achievedCount: 0, days: [] });
      }
      if (url === "/api/goals/7/entries/201" && method === "PATCH") {
        return jsonResponse(
          { error: { code: "VALUE_OUT_OF_RANGE", message: "Value must be between 1 and 200 pages." } },
          422
        );
      }
      return jsonResponse({ error: { code: "NOT_FOUND", message: "not found" } }, 404);
    });
    vi.stubGlobal("fetch", fetchMock);

    const user = userEvent.setup();
    render(<GoalsPage />);

    await user.click(await screen.findByRole("button", { name: "Edit entry 2026-11-14" }));
    const amountInput = screen.getByLabelText("Corrected amount (pages)") as HTMLInputElement;
    await user.clear(amountInput);
    await user.type(amountInput, "999");
    await user.type(screen.getByLabelText("Reason for correction"), "typo");
    await user.click(screen.getByRole("button", { name: "Save correction" }));

    expect(await screen.findByText("Value must be between 1 and 200 pages.")).toBeInTheDocument();
    expect(amountInput.value).toBe("999");
  });

  it("TEST-39d: handles 409 STALE_ENTRY by showing error, closing edit mode, and reloading entries", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-14T05:00:00Z"));

    let entriesCalls = 0;
    let progressCalls = 0;
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();
      const method = init?.method ?? "GET";
      if (url === "/api/goals") return jsonResponse({ goals: [sampleGoal] });
      if (url === "/api/goals/7/entries" && method === "GET") {
        entriesCalls += 1;
        return jsonResponse({
          entries: [
            {
              id: 201,
              goalId: 7,
              entryDate: "2026-11-14",
              value: entriesCalls === 1 ? 15 : 30,
              note: null,
              createdAt: "2026-11-14T01:00:00Z",
              updatedAt: entriesCalls === 1 ? null : "2026-11-14T04:55:00Z",
              version: entriesCalls === 1 ? 0 : 1,
            },
          ],
        });
      }
      if (url === "/api/goals/7/progress") {
        // Issue #105 (O-L7-1): the server's progress — 15 of 20 before the other tab's correction, 30 of 20 after it.
        progressCalls += 1;
        const value = progressCalls === 1 ? 15 : 30;
        return jsonResponse({
          progress: {
            goalId: 7,
            dailyTarget: 20,
            unit: "pages",
            entriesCount: 1,
            achievedCount: value >= 20 ? 1 : 0,
            days: [{ entryDate: "2026-11-14", value, percent: (value / 20) * 100, achieved: value >= 20 }],
          },
        });
      }
      if (url === "/api/goals/7/entries/201" && method === "PATCH") {
        return jsonResponse(
          { error: { code: "STALE_ENTRY", message: "This entry was changed elsewhere. Reload it and try again." } },
          409
        );
      }
      return jsonResponse({ error: { code: "NOT_FOUND", message: "not found" } }, 404);
    });
    vi.stubGlobal("fetch", fetchMock);

    const user = userEvent.setup();
    render(<GoalsPage />);

    await user.click(await screen.findByRole("button", { name: "Edit entry 2026-11-14" }));
    expect(await screen.findByText("75%")).toBeInTheDocument();
    const amountInput = screen.getByLabelText("Corrected amount (pages)");
    await user.clear(amountInput);
    await user.type(amountInput, "25");
    await user.type(screen.getByLabelText("Reason for correction"), "typo");
    await user.click(screen.getByRole("button", { name: "Save correction" }));

    expect(
      await screen.findByText("This entry was changed elsewhere. Reload it and try again.")
    ).toBeInTheDocument();
    await waitFor(() => expect(entriesCalls).toBe(2));
    expect(await screen.findByText("30 pages")).toBeInTheDocument();
    expect(screen.getByText("Edited")).toBeInTheDocument();
    // Issue #105 (O-L7-1): after the 409 the row's percent and Achieved badge follow the reloaded value too.
    await waitFor(() => expect(progressCalls).toBe(2));
    expect(await screen.findByText("150%")).toBeInTheDocument();
    expect(screen.queryByText("75%")).not.toBeInTheDocument();
    expect(screen.getByText("Achieved 1 of 1 logged days")).toBeInTheDocument();
  });

  it("TEST-39e: loads and displays revision history newest first in Asia/Bangkok time", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-14T05:00:00Z"));

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url === "/api/goals") return jsonResponse({ goals: [sampleGoal] });
      if (url === "/api/goals/7/entries") {
        return jsonResponse({
          entries: [
            {
              id: 201,
              goalId: 7,
              entryDate: "2026-11-14",
              value: 30,
              note: "fixed",
              createdAt: "2026-11-14T01:00:00Z",
              updatedAt: "2026-11-14T12:30:00.000Z",
              version: 2,
            },
          ],
        });
      }
      if (url === "/api/goals/7/progress") {
        return jsonResponse({ goalId: 7, dailyTarget: 20, entriesCount: 1, achievedCount: 1, days: [] });
      }
      if (url === "/api/goals/7/entries/201/revisions") {
        return jsonResponse({
          revisions: [
            {
              id: 2,
              changedAt: "2026-11-14T12:30:00.000Z",
              previousValue: 25,
              newValue: 30,
              previousNote: null,
              newNote: null,
              reason: "again",
            },
            {
              id: 1,
              changedAt: "2026-11-14T10:00:00.000Z",
              previousValue: 15,
              newValue: 25,
              previousNote: null,
              newNote: "fixed",
              reason: "typo",
            },
          ],
        });
      }
      return jsonResponse({ error: { code: "NOT_FOUND", message: "not found" } }, 404);
    });
    vi.stubGlobal("fetch", fetchMock);

    const user = userEvent.setup();
    render(<GoalsPage />);

    await user.click(await screen.findByRole("button", { name: "History 2026-11-14" }));

    const first = await screen.findByText(/2026-11-14 19:30/);
    const second = await screen.findByText(/2026-11-14 17:00/);

    expect(first.textContent).toContain("25 → 30");
    expect(first.textContent).toContain("again");
    expect(second.textContent).toContain("15 → 25");
    expect(second.textContent).toContain("fixed");
    expect(second.textContent).toContain("typo");
    expect(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
