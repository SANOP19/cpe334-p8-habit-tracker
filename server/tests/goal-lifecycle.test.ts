import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { app } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";
import { resetDatabase } from "./harness.js";
import { createUser, sessionCookie } from "./helpers/auth.js";
import { clock } from "../src/lib/clock.js";

// F-06 Goal revision, pause and archive — docs/sprints/sprint-2/F-06-goal-lifecycle.md §5 (AC-40..AC-47), §6.
// Progress keeps its response shape (F-06 v1.1, F-05 v1.4): per-day targets show only in percent/achieved.
// Goal events are read with SQL through `eventsOf`, which returns null while the table does not exist,
// so before the migration every check fails on an assertion instead of a crash.
const PASSWORD = "Lifecycle-Test-Pass-1";
const noon = (day: string) => `${day}T12:00:00+07:00`;
const MIGRATION = fileURLToPath(
  new URL("../prisma/migrations/20261130000000_goal_events/migration.sql", import.meta.url),
);

type EventRow = { type: string; dailyTarget: number; effectiveDate: string };

async function eventsOf(goalId: number): Promise<EventRow[] | null> {
  try {
    return await prisma.$queryRawUnsafe<EventRow[]>(
      `SELECT "type"::text AS "type", "dailyTarget", "effectiveDate" FROM "goal_events" WHERE "goalId" = $1 ORDER BY "id"`,
      goalId,
    );
  } catch {
    return null;
  }
}

async function loginAs(email: string): Promise<string> {
  const res = await request(app).post("/api/auth/login").send({ email, password: PASSWORD });
  const cookie = sessionCookie(res);
  if (!cookie) throw new Error(`sign-in failed for ${email}: ${res.status}`);
  return cookie;
}

const withCookie = (req: request.Test, cookie: string | null) => (cookie ? req.set("Cookie", cookie) : req);
const patchTarget = (cookie: string | null, goalId: number | string, body: unknown) =>
  withCookie(request(app).patch(`/api/goals/${goalId}`), cookie).send(body as object);
const patchStatus = (cookie: string | null, goalId: number | string, body: unknown) =>
  withCookie(request(app).patch(`/api/goals/${goalId}/status`), cookie).send(body as object);
const postGoal = (cookie: string, templateId: number, dailyTarget: number) =>
  request(app).post("/api/goals").set("Cookie", cookie).send({ templateId, dailyTarget });
const postEntry = (cookie: string, goalId: number, body: object) =>
  request(app).post(`/api/goals/${goalId}/entries`).set("Cookie", cookie).send(body);
const patchEntry = (cookie: string, goalId: number, entryId: number, body: object) =>
  request(app).patch(`/api/goals/${goalId}/entries/${entryId}`).set("Cookie", cookie).send(body);
const getProgress = (cookie: string, goalId: number) =>
  request(app).get(`/api/goals/${goalId}/progress`).set("Cookie", cookie);
const getEntries = (cookie: string, goalId: number) =>
  request(app).get(`/api/goals/${goalId}/entries`).set("Cookie", cookie);
const getGoal = (cookie: string, goalId: number) => request(app).get(`/api/goals/${goalId}`).set("Cookie", cookie);

describe("F-06 goal revision, pause and archive", () => {
  let aId: number;
  let bId: number;
  let managerId: number;
  let aCookie: string;
  let bCookie: string;
  let managerCookie: string;
  let readingId: number; // 10..50 pages
  let walkingId: number; // 0..30 km
  let studyId: number; // 0..600 minutes

  async function newGoal(templateId: number, dailyTarget: number, day = "2026-11-14"): Promise<number> {
    clock.setMock(noon(day));
    const res = await postGoal(aCookie, templateId, dailyTarget);
    expect(res.status, `POST /api/goals template ${templateId}`).toBe(201);
    return res.body.goal.id;
  }

  async function logEntry(goalId: number, entryDate: string, value: number): Promise<number> {
    clock.setMock(noon(entryDate));
    const res = await postEntry(aCookie, goalId, { entryDate, value });
    expect(res.status, `POST entry ${entryDate}`).toBe(201);
    return res.body.entry.id;
  }

  const dayOf = (progress: { days: Array<{ entryDate: string }> }, date: string) =>
    progress.days.find((d) => d.entryDate === date);

  beforeEach(async () => {
    clock.reset();
    await resetDatabase();
    aId = (await createUser({ email: "a@example.test", password: PASSWORD, role: "PARTICIPANT", displayName: "A" })).id;
    bId = (await createUser({ email: "b@example.test", password: PASSWORD, role: "PARTICIPANT", displayName: "B" })).id;
    managerId = (await createUser({ email: "m@example.test", password: PASSWORD, role: "PROGRAM_MANAGER" })).id;
    aCookie = await loginAs("a@example.test");
    bCookie = await loginAs("b@example.test");
    managerCookie = await loginAs("m@example.test");
    const template = (name: string, unit: string, minValue: number, maxValue: number) =>
      prisma.activityTemplate.create({
        data: { name, unit, minValue, maxValue, status: "PUBLISHED", createdById: managerId },
      });
    readingId = (await template("Reading", "pages", 10, 50)).id;
    walkingId = (await template("Walking", "km", 0, 30)).id;
    studyId = (await template("Study", "minutes", 0, 600)).id;
  });

  afterEach(() => {
    clock.reset();
  });

  it("TEST-40 (AC-40): a target change applies from today; earlier days keep their target; the last change of a day counts", async () => {
    const goalId = await newGoal(readingId, 20, "2026-11-10");
    await logEntry(goalId, "2026-11-12", 15);
    await logEntry(goalId, "2026-11-14", 15);

    clock.setMock(noon("2026-11-14"));
    const first = await patchTarget(aCookie, goalId, { dailyTarget: 15 });
    expect(first.status).toBe(200);
    expect(first.body.goal).toMatchObject({ id: goalId, dailyTarget: 15, status: "ACTIVE" });
    expect(await eventsOf(goalId)).toEqual([
      { type: "CREATED", dailyTarget: 20, effectiveDate: "2026-11-10" },
      { type: "TARGET_REVISED", dailyTarget: 15, effectiveDate: "2026-11-14" },
    ]);

    let progress = (await getProgress(aCookie, goalId)).body.progress;
    expect(progress.dailyTarget).toBe(15);
    expect(dayOf(progress, "2026-11-12")).toMatchObject({ value: 15, percent: 75, achieved: false });
    expect(dayOf(progress, "2026-11-14")).toMatchObject({ value: 15, percent: 100, achieved: true });
    expect(progress.achievedCount).toBe(1);

    const second = await patchTarget(aCookie, goalId, { dailyTarget: 30 });
    expect(second.status).toBe(200);
    progress = (await getProgress(aCookie, goalId)).body.progress;
    expect(dayOf(progress, "2026-11-14")).toMatchObject({ percent: 50, achieved: false });
    expect(dayOf(progress, "2026-11-12")).toMatchObject({ percent: 75, achieved: false });

    // Midnight in Asia/Bangkok decides the effective date, not the UTC date.
    clock.setMock("2026-11-14T16:59:59Z");
    expect((await patchTarget(aCookie, goalId, { dailyTarget: 25 })).status).toBe(200);
    clock.setMock("2026-11-14T17:00:00Z");
    expect((await patchTarget(aCookie, goalId, { dailyTarget: 26 })).status).toBe(200);
    const events = await eventsOf(goalId);
    expect(events?.slice(-2)).toEqual([
      { type: "TARGET_REVISED", dailyTarget: 25, effectiveDate: "2026-11-14" },
      { type: "TARGET_REVISED", dailyTarget: 26, effectiveDate: "2026-11-15" },
    ]);
  });

  it("TEST-41a (AC-41): invalid new targets are rejected and change nothing; minValue and maxValue are accepted", async () => {
    const goalId = await newGoal(readingId, 20);
    for (const dailyTarget of [0, 9.99, 50.01, -1]) {
      const res = await patchTarget(aCookie, goalId, { dailyTarget });
      expect(res.status, `target ${dailyTarget}`).toBe(422);
      expect(res.body.error.code).toBe("TARGET_OUT_OF_RANGE");
    }
    for (const body of [{ dailyTarget: "20" }, { dailyTarget: null }, {}]) {
      const res = await patchTarget(aCookie, goalId, body);
      expect(res.status, JSON.stringify(body)).toBe(422);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
      expect(res.body.error.details).toEqual(expect.arrayContaining([expect.objectContaining({ field: "dailyTarget" })]));
    }
    expect((await getGoal(aCookie, goalId)).body.goal.dailyTarget).toBe(20);
    expect(await eventsOf(goalId)).toHaveLength(1);

    expect((await patchTarget(aCookie, goalId, { dailyTarget: 10 })).status).toBe(200);
    expect((await patchTarget(aCookie, goalId, { dailyTarget: 50 })).status).toBe(200);
    expect((await getGoal(aCookie, goalId)).body.goal.dailyTarget).toBe(50);
  });

  it("TEST-41b (AC-41): the same target is accepted without a new event", async () => {
    const goalId = await newGoal(readingId, 20);
    const res = await patchTarget(aCookie, goalId, { dailyTarget: 20 });
    expect(res.status).toBe(200);
    expect(res.body.goal.dailyTarget).toBe(20);
    expect(await eventsOf(goalId)).toEqual([{ type: "CREATED", dailyTarget: 20, effectiveDate: "2026-11-14" }]);
  });

  it("TEST-42a (AC-42): allowed status changes return the new status and store the matching event", async () => {
    const g1 = await newGoal(readingId, 20);
    for (const status of ["PAUSED", "ACTIVE", "ARCHIVED"]) {
      const res = await patchStatus(aCookie, g1, { status });
      expect(res.status, `G1 → ${status}`).toBe(200);
      expect(res.body.goal).toMatchObject({ id: g1, status });
    }
    expect(await eventsOf(g1)).toEqual(
      ["CREATED", "PAUSED", "RESUMED", "ARCHIVED"].map((type) => ({ type, dailyTarget: 20, effectiveDate: "2026-11-14" })),
    );

    const g2 = await newGoal(walkingId, 5);
    for (const status of ["PAUSED", "ARCHIVED"]) {
      const res = await patchStatus(aCookie, g2, { status });
      expect(res.status, `G2 → ${status}`).toBe(200);
      expect(res.body.goal.status).toBe(status);
    }
    expect((await eventsOf(g2))?.map((e) => e.type)).toEqual(["CREATED", "PAUSED", "ARCHIVED"]);
  });

  it("TEST-42b (AC-42): refused status and target changes answer 409/422 and change nothing", async () => {
    const active = await newGoal(readingId, 20);
    const paused = await newGoal(walkingId, 5);
    const archived = await newGoal(studyId, 30);
    expect((await patchStatus(aCookie, paused, { status: "PAUSED" })).status).toBe(200);
    expect((await patchStatus(aCookie, archived, { status: "ARCHIVED" })).status).toBe(200);
    const eventCounts = async () => [
      (await eventsOf(active))?.length,
      (await eventsOf(paused))?.length,
      (await eventsOf(archived))?.length,
    ];
    const before = await eventCounts();

    const sameActive = await patchStatus(aCookie, active, { status: "ACTIVE" });
    expect(sameActive.status).toBe(409);
    expect(sameActive.body.error.code).toBe("INVALID_STATUS_CHANGE");
    const samePaused = await patchStatus(aCookie, paused, { status: "PAUSED" });
    expect(samePaused.status).toBe(409);
    expect(samePaused.body.error.code).toBe("INVALID_STATUS_CHANGE");

    for (const status of ["ACTIVE", "PAUSED", "ARCHIVED"]) {
      const res = await patchStatus(aCookie, archived, { status });
      expect(res.status, `archived → ${status}`).toBe(409);
      expect(res.body.error.code).toBe("GOAL_ARCHIVED");
    }
    const target = await patchTarget(aCookie, archived, { dailyTarget: 40 });
    expect(target.status).toBe(409);
    expect(target.body.error.code).toBe("GOAL_ARCHIVED");

    for (const body of [{ status: "DONE" }, {}]) {
      const res = await patchStatus(aCookie, active, body);
      expect(res.status, JSON.stringify(body)).toBe(422);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
      expect(res.body.error.details).toEqual(expect.arrayContaining([expect.objectContaining({ field: "status" })]));
    }

    expect((await getGoal(aCookie, active)).body.goal).toMatchObject({ status: "ACTIVE", dailyTarget: 20 });
    expect((await getGoal(aCookie, paused)).body.goal).toMatchObject({ status: "PAUSED", dailyTarget: 5 });
    expect((await getGoal(aCookie, archived)).body.goal).toMatchObject({ status: "ARCHIVED", dailyTarget: 30 });
    expect(await eventCounts()).toEqual(before);
  });

  it("TEST-43 (AC-43): while a goal is paused a new goal may be created; resuming the old one is refused; simultaneous resumes leave one ACTIVE goal", async () => {
    const g1 = await newGoal(readingId, 20);
    expect((await patchStatus(aCookie, g1, { status: "PAUSED" })).status).toBe(200);
    const g2 = await postGoal(aCookie, readingId, 25);
    expect(g2.status).toBe(201);
    const resume = await patchStatus(aCookie, g1, { status: "ACTIVE" });
    expect(resume.status).toBe(409);
    expect(resume.body.error.code).toBe("DUPLICATE_ACTIVE_GOAL");
    expect((await getGoal(aCookie, g1)).body.goal.status).toBe("PAUSED");

    for (let round = 1; round <= 5; round++) {
      const t = await prisma.activityTemplate.create({
        data: { name: `Race ${round}`, unit: "times", minValue: 0, maxValue: 10, status: "PUBLISHED", createdById: managerId },
      });
      const x = await prisma.goal.create({ data: { participantId: aId, templateId: t.id, dailyTarget: 5, status: "PAUSED" } });
      const y = await prisma.goal.create({ data: { participantId: aId, templateId: t.id, dailyTarget: 6, status: "PAUSED" } });
      const results = await Promise.all([
        patchStatus(aCookie, x.id, { status: "ACTIVE" }),
        patchStatus(aCookie, y.id, { status: "ACTIVE" }),
      ]);
      expect(results.map((r) => r.status).sort(), `round ${round}`).toEqual([200, 409]);
      expect(results.find((r) => r.status === 409)?.body.error.code).toBe("DUPLICATE_ACTIVE_GOAL");
      expect(await prisma.goal.count({ where: { templateId: t.id, status: "ACTIVE" } })).toBe(1);
    }
  });

  it("TEST-44 (AC-44): no new entry on a paused or an archived goal; reading stays allowed; Resume allows entries again", async () => {
    const paused = (await prisma.goal.create({ data: { participantId: aId, templateId: readingId, dailyTarget: 20, status: "PAUSED" } })).id;
    const archived = (await prisma.goal.create({ data: { participantId: aId, templateId: walkingId, dailyTarget: 5, status: "ARCHIVED" } })).id;
    clock.setMock(noon("2026-11-14"));
    for (const goalId of [paused, archived]) {
      const res = await postEntry(aCookie, goalId, { entryDate: "2026-11-14", value: 20 });
      expect(res.status, `goal ${goalId}`).toBe(409);
      expect(res.body.error.code).toBe("GOAL_NOT_ACTIVE");
      expect((await getEntries(aCookie, goalId)).status).toBe(200);
      expect((await getProgress(aCookie, goalId)).status).toBe(200);
    }
    expect(await prisma.activityEntry.count()).toBe(0);

    expect((await patchStatus(aCookie, paused, { status: "ACTIVE" })).status).toBe(200);
    expect((await postEntry(aCookie, paused, { entryDate: "2026-11-14", value: 20 })).status).toBe(201);
  });

  it("TEST-45a (AC-45): a correction on a paused or archived goal is refused and nothing changes", async () => {
    const pausedGoal = (await prisma.goal.create({ data: { participantId: aId, templateId: readingId, dailyTarget: 20 } })).id;
    const archivedGoal = (await prisma.goal.create({ data: { participantId: aId, templateId: walkingId, dailyTarget: 5 } })).id;
    const e1 = await logEntry(pausedGoal, "2026-11-14", 15);
    const e2 = await logEntry(archivedGoal, "2026-11-14", 3);
    await prisma.goal.update({ where: { id: pausedGoal }, data: { status: "PAUSED" } });
    await prisma.goal.update({ where: { id: archivedGoal }, data: { status: "ARCHIVED" } });

    clock.setMock(noon("2026-11-14"));
    for (const [goalId, entryId, value] of [
      [pausedGoal, e1, 25],
      [archivedGoal, e2, 4],
    ] as const) {
      const res = await patchEntry(aCookie, goalId, entryId, { value, reason: "typo", version: 0 });
      expect(res.status, `goal ${goalId}`).toBe(409);
      expect(res.body.error.code).toBe("GOAL_NOT_ACTIVE");
      const entry = (await getEntries(aCookie, goalId)).body.entries[0];
      expect(entry).toMatchObject({ id: entryId, version: 0, updatedAt: null });
      const revisions = await request(app)
        .get(`/api/goals/${goalId}/entries/${entryId}/revisions`)
        .set("Cookie", aCookie);
      expect(revisions.body.revisions).toEqual([]);
    }
    expect((await getEntries(aCookie, pausedGoal)).body.entries[0].value).toBe(15);
    expect((await getEntries(aCookie, archivedGoal)).body.entries[0].value).toBe(3);
  });

  it("TEST-45b (AC-45): correcting a day before a target change uses the target of that day", async () => {
    const goalId = await newGoal(readingId, 20, "2026-11-12");
    const entryId = await logEntry(goalId, "2026-11-12", 15);
    clock.setMock(noon("2026-11-14"));
    expect((await patchTarget(aCookie, goalId, { dailyTarget: 10 })).status).toBe(200);
    const res = await patchEntry(aCookie, goalId, entryId, { value: 19, reason: "fix", version: 0 });
    expect(res.status).toBe(200);
    const progress = (await getProgress(aCookie, goalId)).body.progress;
    expect(dayOf(progress, "2026-11-12")).toMatchObject({ value: 19, percent: 95, achieved: false });
  });

  it("TEST-46 (AC-46): both goal routes answer 401, 403 and 404 and change nothing", async () => {
    const goalId = (await prisma.goal.create({ data: { participantId: aId, templateId: readingId, dailyTarget: 20 } })).id;
    const calls = [
      { name: "target", send: (cookie: string | null, id: number | string) => patchTarget(cookie, id, { dailyTarget: 25 }) },
      { name: "status", send: (cookie: string | null, id: number | string) => patchStatus(cookie, id, { status: "PAUSED" }) },
    ];
    for (const call of calls) {
      const none = await call.send(null, goalId);
      expect(none.status, `${call.name} no session`).toBe(401);
      const manager = await call.send(managerCookie, goalId);
      expect(manager.status, `${call.name} manager`).toBe(403);
      const other = await call.send(bCookie, goalId);
      expect(other.status, `${call.name} other participant`).toBe(404);
      expect(other.body.error).toEqual({ code: "NOT_FOUND", message: "Goal not found." });
      const huge = await call.send(aCookie, "2147483648");
      expect(huge.status, `${call.name} id 2147483648`).toBe(404);
      expect(huge.body.error).toEqual({ code: "NOT_FOUND", message: "Goal not found." });
    }
    const goal = await prisma.goal.findUnique({ where: { id: goalId } });
    expect(goal).toMatchObject({ dailyTarget: 20, status: "ACTIVE", participantId: aId });
    expect(bId).toBeGreaterThan(0);
  });

  it("TEST-47a (AC-47): a goal without events keeps Sprint 1 progress, also after its first target change", async () => {
    const goalId = (await prisma.goal.create({ data: { participantId: aId, templateId: readingId, dailyTarget: 20 } })).id;
    await logEntry(goalId, "2026-11-12", 15);
    await logEntry(goalId, "2026-11-13", 25);

    let progress = (await getProgress(aCookie, goalId)).body.progress;
    expect(dayOf(progress, "2026-11-12")).toMatchObject({ percent: 75, achieved: false });
    expect(dayOf(progress, "2026-11-13")).toMatchObject({ percent: 125, achieved: true });

    clock.setMock(noon("2026-11-14"));
    expect((await patchTarget(aCookie, goalId, { dailyTarget: 30 })).status).toBe(200);
    progress = (await getProgress(aCookie, goalId)).body.progress;
    expect(dayOf(progress, "2026-11-12")).toMatchObject({ percent: 75, achieved: false });
    expect(dayOf(progress, "2026-11-13")).toMatchObject({ percent: 125, achieved: true });
  });

  // Added after the review of PR #121: a goal saved before the migration gets its CREATED event before its
  // first change; two simultaneous first changes must not store it twice (it would show twice in F-07 history).
  it("TEST-47c (AC-47): two simultaneous first changes of a goal without events store exactly one CREATED event", async () => {
    clock.setMock(noon("2026-11-14"));
    for (let round = 1; round <= 5; round++) {
      const goal = await prisma.goal.create({ data: { participantId: aId, templateId: studyId, dailyTarget: 20 } });
      const results = await Promise.all([
        patchTarget(aCookie, goal.id, { dailyTarget: 25 }),
        patchTarget(aCookie, goal.id, { dailyTarget: 30 }),
      ]);
      expect(results.map((r) => r.status), `round ${round}`).toEqual([200, 200]);
      const types = (await eventsOf(goal.id))?.map((e) => e.type);
      expect(types?.filter((t) => t === "CREATED"), `round ${round}`).toEqual(["CREATED"]);
      expect(types?.filter((t) => t === "TARGET_REVISED"), `round ${round}`).toHaveLength(2);
      await prisma.goal.update({ where: { id: goal.id }, data: { status: "ARCHIVED" } });
    }
  });

  it("TEST-47b (AC-47): the migration backfill gives an existing goal one CREATED event dated by its Bangkok creation day", async () => {
    const goal = await prisma.goal.create({
      data: { participantId: aId, templateId: readingId, dailyTarget: 12, createdAt: new Date("2026-11-14T17:30:00Z") },
    });
    let sql: string | null = null;
    try {
      sql = await readFile(MIGRATION, "utf8");
    } catch {
      sql = null;
    }
    expect(sql, "migration 20261130000000_goal_events").not.toBeNull();
    const insert = sql!.slice(sql!.indexOf('INSERT INTO "goal_events"'), sql!.indexOf(";", sql!.indexOf('INSERT INTO "goal_events"')) + 1);
    expect(insert.startsWith('INSERT INTO "goal_events"')).toBe(true);
    await prisma.$executeRawUnsafe(insert);
    expect(await eventsOf(goal.id)).toEqual([{ type: "CREATED", dailyTarget: 12, effectiveDate: "2026-11-15" }]);
  });
});
