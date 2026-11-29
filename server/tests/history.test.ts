import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";
import { resetDatabase } from "./harness.js";
import { createUser, sessionCookie } from "./helpers/auth.js";
import { clock } from "../src/lib/clock.js";

// F-07 History and streak — docs/sprints/sprint-2/F-07-history-streak.md §5 (AC-48..AC-52), §6.
const PASSWORD = "History-Test-Pass-1";
const noon = (day: string) => `${day}T12:00:00+07:00`;

async function loginAs(email: string): Promise<string> {
  const res = await request(app).post("/api/auth/login").send({ email, password: PASSWORD });
  const cookie = sessionCookie(res);
  if (!cookie) throw new Error(`sign-in failed for ${email}: ${res.status}`);
  return cookie;
}

const postGoal = (cookie: string, templateId: number, dailyTarget: number) =>
  request(app).post("/api/goals").set("Cookie", cookie).send({ templateId, dailyTarget });
const patchTarget = (cookie: string, goalId: number, dailyTarget: number) =>
  request(app).patch(`/api/goals/${goalId}`).set("Cookie", cookie).send({ dailyTarget });
const patchStatus = (cookie: string, goalId: number, status: string) =>
  request(app).patch(`/api/goals/${goalId}/status`).set("Cookie", cookie).send({ status });
const postEntry = (cookie: string, goalId: number, entryDate: string, value: number) =>
  request(app).post(`/api/goals/${goalId}/entries`).set("Cookie", cookie).send({ entryDate, value });
const patchEntry = (cookie: string, goalId: number, entryId: number, value: number, reason: string, version: number) =>
  request(app).patch(`/api/goals/${goalId}/entries/${entryId}`).set("Cookie", cookie).send({ value, reason, version });
const getHistory = (cookie: string | null, goalId: number | string) => {
  const req = request(app).get(`/api/goals/${goalId}/history`);
  return cookie ? req.set("Cookie", cookie) : req;
};

describe("F-07 goal history and streak", () => {
  let aCookie: string;
  let bCookie: string;
  let managerCookie: string;
  let templateId: number;

  beforeEach(async () => {
    await resetDatabase();
    clock.setMock(new Date(noon("2026-11-10")));
    await createUser({ email: "a@example.test", password: PASSWORD, role: "PARTICIPANT", displayName: "Alice" });
    await createUser({ email: "b@example.test", password: PASSWORD, role: "PARTICIPANT", displayName: "Bob" });
    const mgr = await createUser({
      email: "mgr@example.test",
      password: PASSWORD,
      role: "PROGRAM_MANAGER",
      displayName: "Manager",
    });

    const tpl = await prisma.activityTemplate.create({
      data: { name: "Reading", unit: "pages", minValue: 1, maxValue: 200, status: "PUBLISHED", createdById: mgr.id },
    });
    templateId = tpl.id;

    aCookie = await loginAs("a@example.test");
    bCookie = await loginAs("b@example.test");
    managerCookie = await loginAs("mgr@example.test");
    // Session TTL is 24h; sign in at 2026-11-14 so tests moving between 11-10 and 11-15 keep valid sessions
    clock.setMock(new Date(noon("2026-11-14")));
    aCookie = await loginAs("a@example.test");
    bCookie = await loginAs("b@example.test");
    managerCookie = await loginAs("mgr@example.test");
  });

  afterEach(() => {
    clock.reset();
  });

  it("TEST-48 (AC-48): returns events newest first, days newest first with day target, and works for ARCHIVED goals", async () => {
    clock.setMock(new Date(noon("2026-11-10")));
    const gRes = await postGoal(aCookie, templateId, 20);
    const goalId = gRes.body.goal.id as number;

    clock.setMock(new Date(noon("2026-11-13")));
    await postEntry(aCookie, goalId, "2026-11-12", 15);
    await postEntry(aCookie, goalId, "2026-11-13", 25);
    await patchTarget(aCookie, goalId, 30);

    clock.setMock(new Date(noon("2026-11-14")));
    await patchStatus(aCookie, goalId, "PAUSED");
    await patchStatus(aCookie, goalId, "RESUMED");

    const h1 = await getHistory(aCookie, goalId);
    expect(h1.status).toBe(200);
    expect(h1.body.history.events.map((e: { type: string }) => e.type)).toEqual([
      "RESUMED",
      "PAUSED",
      "TARGET_REVISED",
      "CREATED",
    ]);
    expect(h1.body.history.days).toMatchObject([
      { entryDate: "2026-11-13", value: 25, dailyTarget: 30, percent: 83.3, achieved: false, version: 0 },
      { entryDate: "2026-11-12", value: 15, dailyTarget: 20, percent: 75, achieved: false, version: 0 },
    ]);

    await patchStatus(aCookie, goalId, "ARCHIVED");
    const h2 = await getHistory(aCookie, goalId);
    expect(h2.status).toBe(200);
    expect(h2.body.history.status).toBe("ARCHIVED");
    expect(h2.body.history.events[0].type).toBe("ARCHIVED");
  });

  it("TEST-49 (AC-49): computes streak for cases a, b and c", async () => {
    // Case a: 11-10..11-13 achieved, no entry 11-14 -> 4 / 4
    clock.setMock(new Date(noon("2026-11-10")));
    const gA = (await postGoal(aCookie, templateId, 20)).body.goal.id as number;
    clock.setMock(new Date(noon("2026-11-14")));
    for (const d of ["2026-11-10", "2026-11-11", "2026-11-12", "2026-11-13"]) {
      await postEntry(aCookie, gA, d, 20);
    }
    const resA = await getHistory(aCookie, gA);
    expect(resA.status).toBe(200);
    expect(resA.body.history.streak).toEqual({ current: 4, longest: 4, asOf: "2026-11-14" });

    // Case b: today missed (11-14 = 5) -> 0 / 4
    await postEntry(aCookie, gA, "2026-11-14", 5);
    const resB = await getHistory(aCookie, gA);
    expect(resB.body.history.streak).toEqual({ current: 0, longest: 4, asOf: "2026-11-14" });

    // Case c: gap on 11-11 -> 2 / 2
    clock.setMock(new Date(noon("2026-11-10")));
    const gC = (await postGoal(bCookie, templateId, 20)).body.goal.id as number;
    clock.setMock(new Date(noon("2026-11-14")));
    for (const d of ["2026-11-10", "2026-11-12", "2026-11-13"]) {
      await postEntry(bCookie, gC, d, 20);
    }
    const resC = await getHistory(bCookie, gC);
    expect(resC.body.history.streak).toEqual({ current: 2, longest: 2, asOf: "2026-11-14" });
  });

  it("TEST-50 (AC-50): skips paused days (d), respects later revisions (e), and reflects entry corrections (h)", async () => {
    // Case d: Pause on 11-11, Resume on 11-12 -> 3 / 3
    clock.setMock(new Date(noon("2026-11-10")));
    const gD = (await postGoal(aCookie, templateId, 20)).body.goal.id as number;
    await postEntry(aCookie, gD, "2026-11-10", 20);
    clock.setMock(new Date(noon("2026-11-11")));
    await patchStatus(aCookie, gD, "PAUSED");
    clock.setMock(new Date(noon("2026-11-12")));
    await patchStatus(aCookie, gD, "RESUMED");
    await postEntry(aCookie, gD, "2026-11-12", 20);
    clock.setMock(new Date(noon("2026-11-13")));
    await postEntry(aCookie, gD, "2026-11-13", 20);
    clock.setMock(new Date(noon("2026-11-14")));
    expect((await getHistory(aCookie, gD)).body.history.streak).toEqual({ current: 3, longest: 3, asOf: "2026-11-14" });

    // Case e: 11-10..11-12 = 20, 11-13 = 25, target changed to 30 on 11-13 -> 0 / 3
    clock.setMock(new Date(noon("2026-11-10")));
    const gE = (await postGoal(bCookie, templateId, 20)).body.goal.id as number;
    clock.setMock(new Date(noon("2026-11-13")));
    for (const d of ["2026-11-10", "2026-11-11", "2026-11-12"]) {
      await postEntry(bCookie, gE, d, 20);
    }
    await postEntry(bCookie, gE, "2026-11-13", 25);
    await patchTarget(bCookie, gE, 30);
    clock.setMock(new Date(noon("2026-11-14")));
    expect((await getHistory(bCookie, gE)).body.history.streak).toEqual({ current: 0, longest: 3, asOf: "2026-11-14" });

    // Case h: correction on 11-11 from 5 to 20 -> 2/2 before, 4/4 after
    await patchStatus(bCookie, gE, "ARCHIVED");
    clock.setMock(new Date(noon("2026-11-10")));
    const gH = (await postGoal(bCookie, templateId, 20)).body.goal.id as number;
    clock.setMock(new Date(noon("2026-11-14")));
    await postEntry(bCookie, gH, "2026-11-10", 20);
    const e11 = (await postEntry(bCookie, gH, "2026-11-11", 5)).body.entry;
    await postEntry(bCookie, gH, "2026-11-12", 20);
    await postEntry(bCookie, gH, "2026-11-13", 20);
    expect((await getHistory(bCookie, gH)).body.history.streak).toEqual({ current: 2, longest: 2, asOf: "2026-11-14" });

    await patchEntry(bCookie, gH, e11.id, 20, "typo", 0);
    expect((await getHistory(bCookie, gH)).body.history.streak).toEqual({ current: 4, longest: 4, asOf: "2026-11-14" });
  });

  it("TEST-51 (AC-51): switches asOf and today at 17:00 UTC (Asia/Bangkok midnight)", async () => {
    clock.setMock(new Date(noon("2026-11-10")));
    const goalId = (await postGoal(aCookie, templateId, 20)).body.goal.id as number;
    clock.setMock(new Date(noon("2026-11-14")));
    for (const d of ["2026-11-10", "2026-11-11", "2026-11-12", "2026-11-13"]) {
      await postEntry(aCookie, goalId, d, 20);
    }

    clock.setMock(new Date("2026-11-14T16:59:59.000Z"));
    const before = await getHistory(aCookie, goalId);
    expect(before.status).toBe(200);
    expect(before.body.history.streak).toEqual({ current: 4, longest: 4, asOf: "2026-11-14" });

    clock.setMock(new Date("2026-11-14T17:00:00.000Z"));
    const after = await getHistory(aCookie, goalId);
    expect(after.status).toBe(200);
    expect(after.body.history.streak).toEqual({ current: 0, longest: 4, asOf: "2026-11-15" });
  });

  it("TEST-52 (AC-52): enforces 401, 403, 404 and leaks no data", async () => {
    const goalId = (await postGoal(aCookie, templateId, 20)).body.goal.id as number;
    await postEntry(aCookie, goalId, "2026-11-10", 20);

    const noAuth = await getHistory(null, goalId);
    expect(noAuth.status).toBe(401);
    expect(JSON.stringify(noAuth.body)).not.toContain("Reading");

    const mgr = await getHistory(managerCookie, goalId);
    expect(mgr.status).toBe(403);
    expect(JSON.stringify(mgr.body)).not.toContain("Reading");

    const other = await getHistory(bCookie, goalId);
    expect(other.status).toBe(404);
    expect(other.body).toEqual({ error: { code: "NOT_FOUND", message: "Goal not found." } });

    const bigId = await getHistory(aCookie, 2147483648);
    expect(bigId.status).toBe(404);
    expect(bigId.body).toEqual({ error: { code: "NOT_FOUND", message: "Goal not found." } });
  });
});
