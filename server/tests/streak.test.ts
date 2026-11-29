import { describe, it, expect } from "vitest";

// F-07 History and streak — docs/sprints/sprint-2/F-07-history-streak.md §1.5, §6 (TEST-49u-a..e).
// Loaded dynamically inside each test so RED fails at run time before server/src/lib/streak.ts exists.
describe("F-07 calculateStreak unit tests (BR-11)", () => {
  it("TEST-49u-a (AC-49): case a — today still open counts consecutive days back from yesterday", async () => {
    const { calculateStreak } = await import("../src/lib/streak.js");
    const events = [{ id: 1, type: "CREATED", dailyTarget: 20, effectiveDate: "2026-11-10" }];
    const days = [
      { entryDate: "2026-11-10", value: 20 },
      { entryDate: "2026-11-11", value: 20 },
      { entryDate: "2026-11-12", value: 20 },
      { entryDate: "2026-11-13", value: 20 },
    ];
    expect(calculateStreak(days, events, "2026-11-14", "2026-11-14")).toMatchObject({ current: 4, longest: 4 });
  });

  it("TEST-49u-b (AC-49): case b — today logged below target resets current streak to 0", async () => {
    const { calculateStreak } = await import("../src/lib/streak.js");
    const events = [{ id: 1, type: "CREATED", dailyTarget: 20, effectiveDate: "2026-11-10" }];
    const days = [
      { entryDate: "2026-11-10", value: 20 },
      { entryDate: "2026-11-11", value: 20 },
      { entryDate: "2026-11-12", value: 20 },
      { entryDate: "2026-11-13", value: 20 },
      { entryDate: "2026-11-14", value: 5 },
    ];
    expect(calculateStreak(days, events, "2026-11-14", "2026-11-14")).toMatchObject({ current: 0, longest: 4 });
  });

  it("TEST-49u-c (AC-49): case c — missing day creates a gap", async () => {
    const { calculateStreak } = await import("../src/lib/streak.js");
    const events = [{ id: 1, type: "CREATED", dailyTarget: 20, effectiveDate: "2026-11-10" }];
    const days = [
      { entryDate: "2026-11-10", value: 20 },
      { entryDate: "2026-11-12", value: 20 },
      { entryDate: "2026-11-13", value: 20 },
    ];
    expect(calculateStreak(days, events, "2026-11-14", "2026-11-14")).toMatchObject({ current: 2, longest: 2 });
  });

  it("TEST-49u-d (AC-50): case d — paused day is skipped without breaking the streak", async () => {
    const { calculateStreak } = await import("../src/lib/streak.js");
    const events = [
      { id: 1, type: "CREATED", dailyTarget: 20, effectiveDate: "2026-11-10" },
      { id: 2, type: "PAUSED", dailyTarget: 20, effectiveDate: "2026-11-11" },
      { id: 3, type: "RESUMED", dailyTarget: 20, effectiveDate: "2026-11-12" },
    ];
    const days = [
      { entryDate: "2026-11-10", value: 20 },
      { entryDate: "2026-11-12", value: 20 },
      { entryDate: "2026-11-13", value: 20 },
    ];
    expect(calculateStreak(days, events, "2026-11-14", "2026-11-14")).toMatchObject({ current: 3, longest: 3 });
  });

  it("TEST-49u-e (AC-50): cases e and f — later target revision and archived goal asOf", async () => {
    const { calculateStreak } = await import("../src/lib/streak.js");
    const eventsE = [
      { id: 1, type: "CREATED", dailyTarget: 20, effectiveDate: "2026-11-10" },
      { id: 2, type: "TARGET_REVISED", dailyTarget: 30, effectiveDate: "2026-11-13" },
    ];
    const daysE = [
      { entryDate: "2026-11-10", value: 20 },
      { entryDate: "2026-11-11", value: 20 },
      { entryDate: "2026-11-12", value: 20 },
      { entryDate: "2026-11-13", value: 25 },
    ];
    expect(calculateStreak(daysE, eventsE, "2026-11-14", "2026-11-14")).toMatchObject({ current: 0, longest: 3 });

    const eventsF = [
      { id: 1, type: "CREATED", dailyTarget: 20, effectiveDate: "2026-11-10" },
      { id: 2, type: "ARCHIVED", dailyTarget: 20, effectiveDate: "2026-11-13" },
    ];
    const daysF = [
      { entryDate: "2026-11-10", value: 20 },
      { entryDate: "2026-11-11", value: 20 },
      { entryDate: "2026-11-12", value: 20 },
    ];
    expect(calculateStreak(daysF, eventsF, "2026-11-12", "2026-11-14")).toEqual({
      current: 3,
      longest: 3,
      asOf: "2026-11-12",
    });
  });
});
