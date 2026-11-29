import { describe, it, expect } from "vitest";

// F-08 period bounds — docs/sprints/sprint-2/F-08-summaries.md §1.2, §1.5, §6 (TEST-54u-a, TEST-54u-b).
// Loaded inside each test so that, before the module exists, each test fails on its own assertion.
type Periods = { periodBounds: (period: "week" | "month", date: string) => { start: string; end: string } };

async function loadPeriods(): Promise<Periods | null> {
  try {
    return (await import("../src/lib/periods.js")) as unknown as Periods;
  } catch {
    return null;
  }
}

describe("F-08 period bounds (FR-13, NFR-09)", () => {
  it("TEST-54u-a (AC-54): a week runs Monday to Sunday, also across a month end", async () => {
    const periods = await loadPeriods();
    expect(periods, "server/src/lib/periods.ts").not.toBeNull();
    expect(periods!.periodBounds("week", "2026-11-15")).toEqual({ start: "2026-11-09", end: "2026-11-15" }); // Sunday
    expect(periods!.periodBounds("week", "2026-11-16")).toEqual({ start: "2026-11-16", end: "2026-11-22" }); // Monday
    expect(periods!.periodBounds("week", "2026-11-30")).toEqual({ start: "2026-11-30", end: "2026-12-06" });
  });

  it("TEST-54u-b (AC-54): a month is the calendar month (30, 28 and 29 days)", async () => {
    const periods = await loadPeriods();
    expect(periods, "server/src/lib/periods.ts").not.toBeNull();
    expect(periods!.periodBounds("month", "2026-11-14")).toEqual({ start: "2026-11-01", end: "2026-11-30" });
    expect(periods!.periodBounds("month", "2027-02-10")).toEqual({ start: "2027-02-01", end: "2027-02-28" });
    expect(periods!.periodBounds("month", "2028-02-10")).toEqual({ start: "2028-02-01", end: "2028-02-29" });
  });
});
