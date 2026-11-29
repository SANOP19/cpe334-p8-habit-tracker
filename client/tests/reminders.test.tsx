import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { GoalsPage } from "../src/components/GoalsPage";

// F-09 Reminders section and Today's schedule — docs/sprints/sprint-3/F-09-reminders.md v1.1 §4, §6
// (TEST-UI-15, TEST-UI-16).

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

const goal = {
  id: 7,
  templateId: 1,
  dailyTarget: 20,
  status: "ACTIVE",
  createdAt: "2026-11-10T05:00:00Z",
  template: { id: 1, name: "Reading", unit: "pages", minValue: 10, maxValue: 50 },
};

const reminder = { id: 5, goalId: 7, time: "07:30", days: ["MON"], createdAt: "2026-11-14T05:00:00Z" };
const notFound = () => jsonResponse({ error: { code: "NOT_FOUND", message: "not found" } }, 404);

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("F-09 reminders on the Goals page", () => {
  it("TEST-UI-15 (AC-58, AC-60, AC-61): Add reminder sends POST, shows the row, keeps a 409 message in the card and Delete removes the row", async () => {
    const user = userEvent.setup();
    const posts: unknown[] = [];
    const deletes: string[] = [];
    let todayCalls = 0;
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();
      const method = init?.method ?? "GET";
      if (url === "/api/goals" && method === "GET") return jsonResponse({ goals: [goal] });
      if (url === "/api/goals/7/entries") return jsonResponse({ entries: [] });
      if (url === "/api/goals/7/reminders" && method === "GET") return jsonResponse({ reminders: [] });
      if (url === "/api/goals/7/reminders" && method === "POST") {
        posts.push(JSON.parse(String(init?.body)));
        if (posts.length === 1) return jsonResponse({ reminder }, 201);
        return jsonResponse(
          { error: { code: "DUPLICATE_REMINDER", message: "This goal already has a reminder at that time." } },
          409,
        );
      }
      if (url === "/api/goals/7/reminders/5" && method === "DELETE") {
        deletes.push(url);
        return new Response(null, { status: 204 });
      }
      if (url === "/api/reminders/today") {
        todayCalls += 1;
        return jsonResponse({ reminders: [] });
      }
      return notFound();
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<GoalsPage />);
    const card = (await screen.findByRole("heading", { name: "Reading" })).closest(".card") as HTMLElement;
    const section = within(card);

    // Disabled until a time and a day are chosen
    const addButton = await section.findByRole("button", { name: "Add reminder" });
    expect(addButton).toBeDisabled();
    await user.type(section.getByLabelText("Reminder time"), "07:30");
    expect(addButton).toBeDisabled();
    await user.click(section.getByRole("checkbox", { name: "Mon" }));
    expect(addButton).toBeEnabled();

    await user.click(addButton);
    expect(await section.findByText("Reminder added.")).toBeInTheDocument();
    expect(posts[0]).toEqual({ time: "07:30", days: ["MON"] });
    expect(section.getByText("07:30 · Mon")).toBeInTheDocument();
    // Today's schedule is requested again after a change
    await waitFor(() => expect(todayCalls).toBeGreaterThanOrEqual(2));

    // Same time again → 409 message stays in the card, inputs kept
    await user.type(section.getByLabelText("Reminder time"), "07:30");
    await user.click(section.getByRole("checkbox", { name: "Mon" }));
    await user.click(section.getByRole("button", { name: "Add reminder" }));
    expect(await section.findByRole("alert")).toHaveTextContent("This goal already has a reminder at that time.");
    expect(section.getByLabelText("Reminder time")).toHaveValue("07:30");
    expect(section.getByRole("checkbox", { name: "Mon" })).toBeChecked();

    // Delete → DELETE sent and the row removed
    await user.click(section.getByRole("button", { name: "Delete reminder 07:30" }));
    await waitFor(() => expect(section.queryByText("07:30 · Mon")).not.toBeInTheDocument());
    expect(deletes).toEqual(["/api/goals/7/reminders/5"]);
  });

  it("TEST-UI-16 (AC-62): Today's schedule lists today's reminders in time order with the nothing-is-sent text, then the empty state", async () => {
    let reminders = [
      { reminderId: 1, time: "07:30", goalId: 7, templateName: "Reading" },
      { reminderId: 2, time: "20:00", goalId: 8, templateName: "Walking" },
    ];
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url === "/api/goals") return jsonResponse({ goals: [] });
      if (url === "/api/reminders/today") return jsonResponse({ reminders });
      return notFound();
    });
    vi.stubGlobal("fetch", fetchMock);

    const first = render(<GoalsPage />);
    const schedule = await screen.findByRole("region", { name: "Today's schedule" });
    expect(await within(schedule).findByText("07:30 · Reading")).toBeInTheDocument();
    const rows = within(schedule).getAllByRole("listitem").map((li) => li.textContent);
    expect(rows).toEqual(["07:30 · Reading", "20:00 · Walking"]);
    expect(within(schedule).getByText("Reminders are shown in the app only — nothing is sent.")).toBeInTheDocument();
    first.unmount();

    reminders = [];
    render(<GoalsPage />);
    const empty = await screen.findByRole("region", { name: "Today's schedule" });
    expect(await within(empty).findByText("No reminders today.")).toBeInTheDocument();
    expect(within(empty).getByText("Reminders are shown in the app only — nothing is sent.")).toBeInTheDocument();
  });
});
