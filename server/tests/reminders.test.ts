import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { app } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";
import { resetDatabase } from "./harness.js";
import { createUser, sessionCookie } from "./helpers/auth.js";
import { clock } from "../src/lib/clock.js";

// F-09 Reminder schedule placeholders — docs/sprints/sprint-3/F-09-reminders.md §1.6 (boundary cases),
// §5 (AC-58..AC-63), §6 (TEST-58..TEST-63). All requests are plain HTTP; stored reminders are read with SQL
// through `remindersOf`, which returns null while the table does not exist, so before the migration every
// check fails on an assertion instead of a crash.
const PASSWORD = "Reminder-Test-Pass-1";
const SETUP_TIME = "2026-11-15T12:00:00+07:00"; // Sunday in Asia/Bangkok
const PACKAGE_JSON = fileURLToPath(new URL("../package.json", import.meta.url));

type ReminderRow = { id: number; goalId: number; time: string; days: string[] };

async function remindersOf(goalId: number): Promise<ReminderRow[] | null> {
  try {
    return await prisma.$queryRawUnsafe<ReminderRow[]>(
      `SELECT "id", "goalId", "time", "days" FROM "reminders" WHERE "goalId" = $1 ORDER BY "time"`,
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
const addReminder = (cookie: string | null, goalId: number | string, body: unknown) =>
  withCookie(request(app).post(`/api/goals/${goalId}/reminders`), cookie).send(body as object);
const listReminders = (cookie: string | null, goalId: number | string) =>
  withCookie(request(app).get(`/api/goals/${goalId}/reminders`), cookie);
const deleteReminder = (cookie: string | null, goalId: number | string, reminderId: number | string) =>
  withCookie(request(app).delete(`/api/goals/${goalId}/reminders/${reminderId}`), cookie);
const today = (cookie: string | null) => withCookie(request(app).get("/api/reminders/today"), cookie);

describe("F-09 reminder schedule placeholders", () => {
  let managerId: number;
  let aCookie: string;
  let bCookie: string;
  let managerCookie: string;
  let readingId: number;
  let walkingId: number;
  let studyId: number;

  async function newGoal(cookie: string, templateId: number, dailyTarget = 20): Promise<number> {
    const res = await request(app).post("/api/goals").set("Cookie", cookie).send({ templateId, dailyTarget });
    expect(res.status, `POST /api/goals ${templateId}`).toBe(201);
    return res.body.goal.id;
  }

  async function setStatus(cookie: string, goalId: number, status: string) {
    const res = await request(app).patch(`/api/goals/${goalId}/status`).set("Cookie", cookie).send({ status });
    expect(res.status, `status ${status}`).toBe(200);
  }

  async function add(cookie: string, goalId: number, time: string, days: string[]): Promise<number> {
    const res = await addReminder(cookie, goalId, { time, days });
    expect(res.status, `POST reminder ${time} ${days.join(",")}`).toBe(201);
    return res.body.reminder.id;
  }

  beforeEach(async () => {
    clock.reset();
    await resetDatabase();
    await createUser({ email: "a@example.test", password: PASSWORD, role: "PARTICIPANT", displayName: "A" });
    await createUser({ email: "b@example.test", password: PASSWORD, role: "PARTICIPANT", displayName: "B" });
    managerId = (await createUser({ email: "m@example.test", password: PASSWORD, role: "PROGRAM_MANAGER" })).id;
    // Sessions last 24 h: every mocked time below is within 24 h of this sign-in.
    clock.setMock(SETUP_TIME);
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

  it("TEST-58 (AC-58): reminders are added to ACTIVE and PAUSED goals and listed by time with days in canonical order", async () => {
    const active = await newGoal(aCookie, readingId);
    const paused = await newGoal(aCookie, walkingId, 5);
    await setStatus(aCookie, paused, "PAUSED");

    const evening = await addReminder(aCookie, active, { time: "20:00", days: ["FRI"] });
    expect(evening.status).toBe(201);
    const morning = await addReminder(aCookie, active, { time: "07:30", days: ["WED", "MON"] });
    expect(morning.status).toBe(201);
    expect(morning.body).toEqual({
      reminder: { id: expect.any(Number), goalId: active, time: "07:30", days: ["MON", "WED"], createdAt: expect.any(String) },
    });
    const onPaused = await addReminder(aCookie, paused, { time: "09:00", days: ["SAT", "SUN"] });
    expect(onPaused.status).toBe(201);

    const list = await listReminders(aCookie, active);
    expect(list.status).toBe(200);
    expect(list.body.reminders.map((r: ReminderRow) => [r.time, r.days])).toEqual([
      ["07:30", ["MON", "WED"]],
      ["20:00", ["FRI"]],
    ]);
    expect(list.body.reminders[0]).toEqual(morning.body.reminder);

    const pausedList = await listReminders(aCookie, paused);
    expect(pausedList.status).toBe(200);
    expect(pausedList.body.reminders.map((r: ReminderRow) => r.time)).toEqual(["09:00"]);

    // Stored in the database (survives a reload or a restart)
    expect((await remindersOf(active))?.map((r) => [r.time, r.days])).toEqual([
      ["07:30", ["MON", "WED"]],
      ["20:00", ["FRI"]],
    ]);
  });

  it("TEST-59 (AC-59): invalid times and days give 422 with the field in details and store nothing; 00:00 and 23:59 are accepted", async () => {
    const goal = await newGoal(aCookie, readingId);
    const timeMessage = "Must be a time from 00:00 to 23:59 (HH:MM)";
    const daysMessage = "Choose one or more days: MON, TUE, WED, THU, FRI, SAT, SUN, each once";

    for (const time of ["24:00", "7:05", "12:60", "", "7.30"]) {
      const res = await addReminder(aCookie, goal, { time, days: ["MON"] });
      expect(res.status, `time ${JSON.stringify(time)}`).toBe(422);
      expect(res.body).toEqual({
        error: { code: "VALIDATION_ERROR", message: "Invalid reminder.", details: [{ field: "time", message: timeMessage }] },
      });
    }
    for (const days of [[], ["SUNDAY"], ["MON", "MON"]]) {
      const res = await addReminder(aCookie, goal, { time: "08:00", days });
      expect(res.status, `days ${JSON.stringify(days)}`).toBe(422);
      expect(res.body).toEqual({
        error: { code: "VALIDATION_ERROR", message: "Invalid reminder.", details: [{ field: "days", message: daysMessage }] },
      });
    }
    expect(await remindersOf(goal)).toEqual([]);

    expect((await addReminder(aCookie, goal, { time: "00:00", days: ["MON"] })).status).toBe(201);
    expect((await addReminder(aCookie, goal, { time: "23:59", days: ["SUN"] })).status).toBe(201);
    expect((await remindersOf(goal))?.map((r) => r.time)).toEqual(["00:00", "23:59"]);
  });

  it("TEST-60 (AC-60): limit of 3, one reminder per time, archived goals refused, simultaneous adds never exceed 3", async () => {
    const goal = await newGoal(aCookie, readingId);
    await add(aCookie, goal, "06:00", ["MON"]);
    await add(aCookie, goal, "07:00", ["MON"]);

    // Same time again → 409 (before the limit is reached)
    const duplicate = await addReminder(aCookie, goal, { time: "07:00", days: ["TUE"] });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body).toEqual({
      error: { code: "DUPLICATE_REMINDER", message: "This goal already has a reminder at that time." },
    });

    // 3rd → 201, 4th → 422
    await add(aCookie, goal, "08:00", ["MON"]);
    const fourth = await addReminder(aCookie, goal, { time: "09:00", days: ["MON"] });
    expect(fourth.status).toBe(422);
    expect(fourth.body).toEqual({
      error: { code: "REMINDER_LIMIT", message: "A goal can have at most 3 reminders." },
    });
    expect(await remindersOf(goal)).toHaveLength(3);

    // Archived goal → 409 GOAL_ARCHIVED (a valid body, so the archived check decides)
    const archived = await newGoal(aCookie, walkingId, 5);
    await setStatus(aCookie, archived, "ARCHIVED");
    const onArchived = await addReminder(aCookie, archived, { time: "10:00", days: ["MON"] });
    expect(onArchived.status).toBe(409);
    expect(onArchived.body.error.code).toBe("GOAL_ARCHIVED");
    expect(await remindersOf(archived)).toEqual([]);

    // Race: a goal with 2 reminders gets 2 simultaneous adds with different times, 5 rounds
    const race = await newGoal(aCookie, studyId, 30);
    await add(aCookie, race, "05:00", ["MON"]);
    await add(aCookie, race, "05:30", ["MON"]);
    for (let round = 0; round < 5; round += 1) {
      const [first, second] = await Promise.all([
        addReminder(aCookie, race, { time: `1${round}:00`, days: ["MON"] }),
        addReminder(aCookie, race, { time: `1${round}:30`, days: ["MON"] }),
      ]);
      expect([first.status, second.status].sort(), `round ${round}`).toEqual([201, 422]);
      const rows = await remindersOf(race);
      expect(rows, `round ${round}`).toHaveLength(3);
      const added = [first, second].find((r) => r.status === 201)!;
      expect((await deleteReminder(aCookie, race, added.body.reminder.id)).status).toBe(204);
    }
  });

  it("TEST-61 (AC-61): the owner deletes a reminder; unknown or other-goal reminders give 404; archived goals give 409", async () => {
    const goal = await newGoal(aCookie, readingId);
    const other = await newGoal(aCookie, walkingId, 5);
    const own = await add(aCookie, goal, "07:00", ["MON"]);
    const keep = await add(aCookie, goal, "08:00", ["MON"]);
    const othersReminder = await add(aCookie, other, "09:00", ["TUE"]);

    const removed = await deleteReminder(aCookie, goal, own);
    expect(removed.status).toBe(204);
    expect(removed.text).toBe("");
    expect((await remindersOf(goal))?.map((r) => r.id)).toEqual([keep]);

    const unknown = await deleteReminder(aCookie, goal, 999999);
    expect(unknown.status).toBe(404);
    expect(unknown.body).toEqual({ error: { code: "NOT_FOUND", message: "Reminder not found." } });

    const throughWrongGoal = await deleteReminder(aCookie, goal, othersReminder);
    expect(throughWrongGoal.status).toBe(404);
    expect(throughWrongGoal.body).toEqual({ error: { code: "NOT_FOUND", message: "Reminder not found." } });
    expect((await remindersOf(other))?.map((r) => r.id)).toEqual([othersReminder]);

    // Archived goal: its reminder stays (409), and an unknown id is still 404 (404 before 409)
    await setStatus(aCookie, other, "ARCHIVED");
    const onArchived = await deleteReminder(aCookie, other, othersReminder);
    expect(onArchived.status).toBe(409);
    expect(onArchived.body.error.code).toBe("GOAL_ARCHIVED");
    expect((await remindersOf(other))?.map((r) => r.id)).toEqual([othersReminder]);
    const unknownOnArchived = await deleteReminder(aCookie, other, 999999);
    expect(unknownOnArchived.status).toBe(404);

    // The archived goal's reminders are still listed
    const list = await listReminders(aCookie, other);
    expect(list.status).toBe(200);
    expect(list.body.reminders.map((r: ReminderRow) => r.id)).toEqual([othersReminder]);
  });

  it("TEST-62 (AC-62): today's schedule has only ACTIVE goals' reminders for the Bangkok weekday, switching at 17:00 UTC; nothing is sent", async () => {
    const active = await newGoal(aCookie, readingId);
    const paused = await newGoal(aCookie, walkingId, 5);
    await add(aCookie, active, "08:00", ["SUN"]);
    await add(aCookie, active, "07:00", ["MON"]);
    await add(aCookie, paused, "06:00", ["SUN"]);
    await setStatus(aCookie, paused, "PAUSED");
    // B's reminder on Sunday must not appear in A's schedule
    const bGoal = await newGoal(bCookie, readingId);
    await add(bCookie, bGoal, "05:00", ["SUN"]);

    clock.setMock("2026-11-15T16:59:59Z"); // Sunday 23:59:59 in Asia/Bangkok
    const sunday = await today(aCookie);
    expect(sunday.status).toBe(200);
    expect(sunday.body).toEqual({
      reminders: [{ reminderId: expect.any(Number), time: "08:00", goalId: active, templateName: "Reading" }],
    });

    clock.setMock("2026-11-15T17:00:00Z"); // Monday 00:00 in Asia/Bangkok
    const monday = await today(aCookie);
    expect(monday.status).toBe(200);
    expect(monday.body).toEqual({
      reminders: [{ reminderId: expect.any(Number), time: "07:00", goalId: active, templateName: "Reading" }],
    });

    // BR-12: no sending or scheduling dependency in the server
    const pkg = JSON.parse(await readFile(PACKAGE_JSON, "utf8")) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const names = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
    for (const banned of ["nodemailer", "twilio", "web-push", "node-cron", "firebase-admin"]) {
      expect(names, banned).not.toContain(banned);
    }
  });

  it("TEST-63 (AC-63): the four routes give 401 without a session, 403 to managers, 404 for others' goals and ids above INT4; nothing changes", async () => {
    const goal = await newGoal(aCookie, readingId);
    const reminder = await add(aCookie, goal, "07:00", ["MON"]);
    const body = { time: "08:00", days: ["MON"] };

    // No session → 401
    for (const res of [
      await addReminder(null, goal, body),
      await listReminders(null, goal),
      await deleteReminder(null, goal, reminder),
      await today(null),
    ]) {
      expect(res.status).toBe(401);
      expect(res.body).toEqual({ error: { code: "UNAUTHENTICATED", message: "Please sign in." } });
    }

    // Program manager → 403
    for (const res of [
      await addReminder(managerCookie, goal, body),
      await listReminders(managerCookie, goal),
      await deleteReminder(managerCookie, goal, reminder),
      await today(managerCookie),
    ]) {
      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe("FORBIDDEN");
    }

    // Another participant → 404 "Goal not found."
    for (const res of [
      await addReminder(bCookie, goal, body),
      await listReminders(bCookie, goal),
      await deleteReminder(bCookie, goal, reminder),
    ]) {
      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: { code: "NOT_FOUND", message: "Goal not found." } });
    }
    const bToday = await today(bCookie);
    expect(bToday.status).toBe(200);
    expect(bToday.body).toEqual({ reminders: [] });

    // Ids above INT4 → 404
    for (const res of [
      await addReminder(aCookie, 2147483648, body),
      await listReminders(aCookie, 2147483648),
      await deleteReminder(aCookie, 2147483648, reminder),
    ]) {
      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: { code: "NOT_FOUND", message: "Goal not found." } });
    }
    const bigReminder = await deleteReminder(aCookie, goal, 2147483648);
    expect(bigReminder.status).toBe(404);
    expect(bigReminder.body).toEqual({ error: { code: "NOT_FOUND", message: "Reminder not found." } });

    // Nothing changed
    expect((await remindersOf(goal))?.map((r) => [r.id, r.time])).toEqual([[reminder, "07:00"]]);
  });
});
