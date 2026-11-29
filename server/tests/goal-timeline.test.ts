import { describe, it, expect } from "vitest";

// F-06 goal timeline helpers — docs/sprints/sprint-2/F-06-goal-lifecycle.md §1.2, §3, §6 (TEST-40u-a..c).
// The module is loaded inside each test so that, before it exists, each test fails on its own
// assertion while the rest of the suite still runs (server/tsconfig.json does not compile tests).

type Timeline = {
  targetOn: (events: unknown[], date: string, fallbackTarget: number) => number;
  statusOn: (events: unknown[], date: string, fallbackStatus: string) => string;
  goalStartDate: (events: unknown[], entries: Array<{ entryDate: string }>) => string | null;
};

async function loadTimeline(): Promise<Timeline | null> {
  try {
    return (await import("../src/lib/goal-timeline.js")) as unknown as Timeline;
  } catch {
    return null;
  }
}

const event = (id: number, type: string, dailyTarget: number, effectiveDate: string) => ({
  id,
  type,
  dailyTarget,
  effectiveDate,
});

describe("F-06 goal timeline helpers (BR-10, BR-14)", () => {
  it("TEST-40u-a (AC-40): targetOn uses the latest event on or before the day; the last change of a day counts", async () => {
    const timeline = await loadTimeline();
    expect(timeline, "server/src/lib/goal-timeline.ts").not.toBeNull();
    // Given out of order on purpose: the helper must order by date, then by id.
    const events = [
      event(3, "TARGET_REVISED", 30, "2026-11-14"),
      event(1, "CREATED", 20, "2026-11-10"),
      event(2, "TARGET_REVISED", 15, "2026-11-14"),
    ];
    expect(timeline!.targetOn(events, "2026-11-09", 99)).toBe(20); // before the first event: first event's target
    expect(timeline!.targetOn(events, "2026-11-12", 99)).toBe(20);
    expect(timeline!.targetOn(events, "2026-11-14", 99)).toBe(30); // two changes on 14 Nov: the last one counts
    expect(timeline!.targetOn(events, "2026-11-20", 99)).toBe(30);
  });

  it("TEST-40u-b (AC-42): statusOn gives the status after the last event of each day", async () => {
    const timeline = await loadTimeline();
    expect(timeline, "server/src/lib/goal-timeline.ts").not.toBeNull();
    const events = [
      event(1, "CREATED", 20, "2026-11-10"),
      event(2, "PAUSED", 20, "2026-11-12"),
      event(3, "RESUMED", 20, "2026-11-12"),
      event(4, "PAUSED", 20, "2026-11-13"),
      event(5, "ARCHIVED", 20, "2026-11-14"),
    ];
    const days = ["2026-11-09", "2026-11-10", "2026-11-11", "2026-11-12", "2026-11-13", "2026-11-14", "2026-11-15"];
    expect(days.map((d) => timeline!.statusOn(events, d, "ACTIVE"))).toEqual([
      "ACTIVE",
      "ACTIVE",
      "ACTIVE",
      "ACTIVE",
      "PAUSED",
      "ARCHIVED",
      "ARCHIVED",
    ]);
    // A target change keeps the previous status.
    const revised = [event(1, "CREATED", 20, "2026-11-10"), event(2, "PAUSED", 20, "2026-11-11"), event(3, "TARGET_REVISED", 25, "2026-11-12")];
    expect(timeline!.statusOn(revised, "2026-11-12", "ACTIVE")).toBe("PAUSED");
  });

  it("TEST-40u-c (AC-47): a goal without events uses its current target and status; the start date is the earliest event or entry", async () => {
    const timeline = await loadTimeline();
    expect(timeline, "server/src/lib/goal-timeline.ts").not.toBeNull();
    const entries = [{ entryDate: "2026-11-12" }, { entryDate: "2026-11-10" }];
    expect(timeline!.targetOn([], "2026-11-12", 20)).toBe(20);
    expect(timeline!.statusOn([], "2026-11-12", "ACTIVE")).toBe("ACTIVE");
    expect(timeline!.statusOn([], "2026-11-12", "PAUSED")).toBe("PAUSED");
    expect(timeline!.goalStartDate([], entries)).toBe("2026-11-10");
    expect(timeline!.goalStartDate([event(1, "CREATED", 20, "2026-11-12")], entries)).toBe("2026-11-10");
    expect(timeline!.goalStartDate([event(1, "CREATED", 20, "2026-11-09")], entries)).toBe("2026-11-09");
    expect(timeline!.goalStartDate([], [])).toBeNull();
  });
});
