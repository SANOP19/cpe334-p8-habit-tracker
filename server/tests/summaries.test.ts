import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";
import { resetDatabase } from "./harness.js";
import { createUser, sessionCookie } from "./helpers/auth.js";
import { clock } from "../src/lib/clock.js";

// F-08 Weekly and monthly progress summaries — docs/sprints/sprint-2/F-08-summaries.md §1.5 (worked example),
// §5 (AC-53..AC-57), §6 (TEST-53..TEST-57). All data is created through the API with the clock mocked.
const PASSWORD = "Summary-Test-Pass-1";
const noon = (day: string) => `${day}T12:00:00+07:00`;

async function loginAs(email: string): Promise<string> {
  const res = await request(app).post("/api/auth/login").send({ email, password: PASSWORD });
  const cookie = sessionCookie(res);
  if (!cookie) throw new Error(`sign-in failed for ${email}: ${res.status}`);
  return cookie;
}

const getSummary = (cookie: string | null, query: string) => {
  const req = request(app).get(`/api/summaries${query}`);
  return cookie ? req.set("Cookie", cookie) : req;
};

describe("F-08 weekly and monthly summaries", () => {
  let managerId: number;
  let aCookie: string;
  let bCookie: string;
  let managerCookie: string;
  let readingId: number; // 10..50 pages
  let walkingId: number; // 0..30 km
  let studyId: number; // 0..600 minutes

  async function at(day: string) {
    clock.setMock(noon(day));
  }

  async function newGoal(cookie: string, templateId: number, dailyTarget: number): Promise<number> {
    const res = await request(app).post("/api/goals").set("Cookie", cookie).send({ templateId, dailyTarget });
    expect(res.status, `POST /api/goals ${templateId}`).toBe(201);
    return res.body.goal.id;
  }

  async function log(cookie: string, goalId: number, entryDate: string, value: number): Promise<number> {
    await at(entryDate);
    const res = await request(app).post(`/api/goals/${goalId}/entries`).set("Cookie", cookie).send({ entryDate, value });
    expect(res.status, `POST entry ${entryDate}`).toBe(201);
    return res.body.entry.id;
  }

  async function setStatus(cookie: string, goalId: number, status: string) {
    const res = await request(app).patch(`/api/goals/${goalId}/status`).set("Cookie", cookie).send({ status });
    expect(res.status, `status ${status}`).toBe(200);
  }

  // §1.5 worked example: G (Reading, target 20) and H (Walking, target 5), both created on 11-10, H after G.
  async function workedExample(cookie: string) {
    await at("2026-11-10");
    const g = await newGoal(cookie, readingId, 20);
    const h = await newGoal(cookie, walkingId, 5);
    await log(cookie, g, "2026-11-10", 20);
    await log(cookie, h, "2026-11-10", 5);
    await log(cookie, g, "2026-11-11", 10);
    await at("2026-11-12");
    await setStatus(cookie, g, "PAUSED");
    await setStatus(cookie, h, "ARCHIVED");
    await at("2026-11-13");
    await setStatus(cookie, g, "ACTIVE");
    await log(cookie, g, "2026-11-13", 25);
    await at("2026-11-14");
    return { g, h };
  }

  const expectedWeek = (g: number, h: number) => ({
    summary: {
      period: "week",
      start: "2026-11-09",
      end: "2026-11-15",
      goals: [
        { goalId: h, templateName: "Walking", unit: "km", status: "ARCHIVED", activeDays: 2, loggedDays: 1, achievedDays: 1, completionRate: 50, totalValue: 5 },
        { goalId: g, templateName: "Reading", unit: "pages", status: "ACTIVE", activeDays: 3, loggedDays: 3, achievedDays: 2, completionRate: 66.6, totalValue: 55 },
      ],
      overall: { activeDays: 5, achievedDays: 3, completionRate: 60 },
    },
  });

  beforeEach(async () => {
    clock.reset();
    await resetDatabase();
    await createUser({ email: "a@example.test", password: PASSWORD, role: "PARTICIPANT", displayName: "A" });
    await createUser({ email: "b@example.test", password: PASSWORD, role: "PARTICIPANT", displayName: "B" });
    managerId = (await createUser({ email: "m@example.test", password: PASSWORD, role: "PROGRAM_MANAGER" })).id;
    // Sessions last 24 h: sign in at the latest mocked time used below so no session expires while the clock moves.
    clock.setMock(noon("2026-11-14"));
    aCookie = await loginAs("a@example.test");
    bCookie = await loginAs("b@example.test");
    managerCookie = await loginAs("m@example.test");
    const template = (name: string, unit: string, minValue: number, maxValue: number) =>
      prisma.activityTemplate.create({ data: { name, unit, minValue, maxValue, status: "PUBLISHED", createdById: managerId } });
    readingId = (await template("Reading", "pages", 10, 50)).id;
    walkingId = (await template("Walking", "km", 0, 30)).id;
    studyId = (await template("Study", "minutes", 0, 600)).id;
  });

  afterEach(() => {
    clock.reset();
  });

  it("TEST-53 (AC-53): the week of today gives the worked-example counts per goal and overall", async () => {
    const { g, h } = await workedExample(aCookie);
    const res = await getSummary(aCookie, "?period=week&date=2026-11-14");
    expect(res.status).toBe(200);
    expect(res.body).toEqual(expectedWeek(g, h));
  });

  it("TEST-54a (AC-54): a period before every goal is empty; a period after today has zeros and null rates", async () => {
    const { g, h } = await workedExample(aCookie);
    const before = await getSummary(aCookie, "?period=week&date=2026-11-08");
    expect(before.status).toBe(200);
    expect(before.body).toEqual({
      summary: { period: "week", start: "2026-11-02", end: "2026-11-08", goals: [], overall: { activeDays: 0, achievedDays: 0, completionRate: null } },
    });
    const after = await getSummary(aCookie, "?period=week&date=2026-11-30");
    expect(after.status).toBe(200);
    expect(after.body.summary).toMatchObject({ start: "2026-11-30", end: "2026-12-06", overall: { activeDays: 0, achievedDays: 0, completionRate: null } });
    expect(after.body.summary.goals).toEqual([
      expect.objectContaining({ goalId: h, activeDays: 0, loggedDays: 0, achievedDays: 0, completionRate: null, totalValue: 0 }),
      expect.objectContaining({ goalId: g, activeDays: 0, loggedDays: 0, achievedDays: 0, completionRate: null, totalValue: 0 }),
    ]);
  });

  it("TEST-54b (AC-54): the month of today covers 1-30 November with the same counts", async () => {
    const { g, h } = await workedExample(aCookie);
    const res = await getSummary(aCookie, "?period=month&date=2026-11-14");
    expect(res.status).toBe(200);
    const week = expectedWeek(g, h).summary;
    expect(res.body.summary).toEqual({ ...week, period: "month", start: "2026-11-01", end: "2026-11-30" });
  });

  it("TEST-55 (AC-55): each day uses its own target and a corrected value counts", async () => {
    await at("2026-11-12");
    const goalId = await newGoal(aCookie, studyId, 20);
    const entry12 = await log(aCookie, goalId, "2026-11-12", 15);
    await at("2026-11-13");
    expect((await request(app).patch(`/api/goals/${goalId}`).set("Cookie", aCookie).send({ dailyTarget: 10 })).status).toBe(200);
    await log(aCookie, goalId, "2026-11-13", 12);
    await at("2026-11-14");

    let res = await getSummary(aCookie, "?period=week&date=2026-11-14");
    expect(res.status).toBe(200);
    expect(res.body.summary.goals[0]).toMatchObject({ goalId, activeDays: 2, loggedDays: 2, achievedDays: 1, completionRate: 50 });

    const fix = await request(app)
      .patch(`/api/goals/${goalId}/entries/${entry12}`)
      .set("Cookie", aCookie)
      .send({ value: 20, reason: "typo", version: 0 });
    expect(fix.status).toBe(200);
    res = await getSummary(aCookie, "?period=week&date=2026-11-14");
    expect(res.body.summary.goals[0]).toMatchObject({ activeDays: 2, achievedDays: 2, completionRate: 100, totalValue: 32 });
  });

  it("TEST-56 (AC-56): an invalid or missing period or date is 422 with the field", async () => {
    for (const [query, field] of [
      ["?period=day", "period"],
      ["", "period"],
      ["?period=week&date=2026-02-30", "date"],
      ["?period=week&date=14-11-2026", "date"],
    ] as const) {
      const res = await getSummary(aCookie, query);
      expect(res.status, query || "(no query)").toBe(422);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
      expect(res.body.error.details).toEqual(expect.arrayContaining([expect.objectContaining({ field })]));
    }
  });

  it("TEST-57 (AC-57): only the caller's own data counts; manager 403; no session 401", async () => {
    const { g, h } = await workedExample(aCookie);
    await at("2026-11-13");
    const bGoal = await newGoal(bCookie, readingId, 10);
    await log(bCookie, bGoal, "2026-11-13", 40);
    await at("2026-11-14");

    const mine = await getSummary(aCookie, "?period=week&date=2026-11-14");
    expect(mine.body).toEqual(expectedWeek(g, h));
    const theirs = await getSummary(bCookie, "?period=week&date=2026-11-14");
    expect(theirs.status).toBe(200);
    expect(theirs.body.summary.goals.map((x: { goalId: number }) => x.goalId)).toEqual([bGoal]);
    expect(theirs.body.summary.goals[0]).toMatchObject({ activeDays: 1, achievedDays: 1, totalValue: 40 });

    const manager = await getSummary(managerCookie, "?period=week&date=2026-11-14");
    expect(manager.status).toBe(403);
    expect(manager.body).toEqual({ error: { code: "FORBIDDEN", message: "You do not have permission to do this." } });
    const none = await getSummary(null, "?period=week&date=2026-11-14");
    expect(none.status).toBe(401);
  });
});
