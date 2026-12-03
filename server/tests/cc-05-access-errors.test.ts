import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import { app } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";
import { clock } from "../src/lib/clock.js";
import { addDays } from "../src/lib/periods.js";
import { resetDatabase } from "./harness.js";
import { createUser, sessionCookie } from "./helpers/auth.js";

// CC-05 Hardening (AC-64, AC-65) — docs/sprints/sprint-3/CC-05-hardening.md v1.1, Issue #132.
const PASSWORD = "Correct-Horse-1";

type HttpMethod = "get" | "post" | "patch" | "delete";

interface RouteIds {
  bTemplateId: number;
  bGoalId: number;
  bEntryId: number;
  bReminderId: number;
}

interface ProtectedRouteSpec {
  method: HttpMethod;
  pattern: string;
  roleRule: "ANY" | "PARTICIPANT" | "PROGRAM_MANAGER";
  ownershipTarget?: "OTHER_PARTICIPANT" | "OTHER_MANAGER";
  buildPath: (ids: RouteIds) => string;
  body?: () => Record<string, unknown>;
}

const PUBLIC_ROUTES = new Set([
  "GET /api/health",
  "GET /api/ready",
  "POST /api/auth/login",
]);

const TEST_ONLY_ROUTES = new Set(["GET /api/test/unexpected-error"]);

const PROTECTED_MATRIX: ProtectedRouteSpec[] = [
  { method: "get", pattern: "/api/auth/me", roleRule: "ANY", buildPath: () => "/api/auth/me" },
  { method: "post", pattern: "/api/auth/logout", roleRule: "ANY", buildPath: () => "/api/auth/logout" },

  { method: "get", pattern: "/api/templates", roleRule: "ANY", buildPath: () => "/api/templates" },
  {
    method: "post",
    pattern: "/api/templates",
    roleRule: "PROGRAM_MANAGER",
    buildPath: () => "/api/templates",
    body: () => ({ name: "Unauthorized", unit: "pages", minValue: 1, maxValue: 50 }),
  },
  {
    method: "post",
    pattern: "/api/templates/:id/publish",
    roleRule: "PROGRAM_MANAGER",
    ownershipTarget: "OTHER_MANAGER",
    buildPath: (ids) => `/api/templates/${ids.bTemplateId}/publish`,
  },

  {
    method: "post",
    pattern: "/api/goals",
    roleRule: "PARTICIPANT",
    buildPath: () => "/api/goals",
    body: () => ({ templateId: 1, dailyTarget: 10 }),
  },
  { method: "get", pattern: "/api/goals", roleRule: "PARTICIPANT", buildPath: () => "/api/goals" },
  {
    method: "get",
    pattern: "/api/goals/:id",
    roleRule: "PARTICIPANT",
    ownershipTarget: "OTHER_PARTICIPANT",
    buildPath: (ids) => `/api/goals/${ids.bGoalId}`,
  },
  {
    method: "patch",
    pattern: "/api/goals/:id",
    roleRule: "PARTICIPANT",
    ownershipTarget: "OTHER_PARTICIPANT",
    buildPath: (ids) => `/api/goals/${ids.bGoalId}`,
    body: () => ({ dailyTarget: 20 }),
  },
  {
    method: "patch",
    pattern: "/api/goals/:id/status",
    roleRule: "PARTICIPANT",
    ownershipTarget: "OTHER_PARTICIPANT",
    buildPath: (ids) => `/api/goals/${ids.bGoalId}/status`,
    body: () => ({ status: "PAUSED" }),
  },
  {
    method: "get",
    pattern: "/api/goals/:id/history",
    roleRule: "PARTICIPANT",
    ownershipTarget: "OTHER_PARTICIPANT",
    buildPath: (ids) => `/api/goals/${ids.bGoalId}/history`,
  },
  {
    method: "post",
    pattern: "/api/goals/:id/entries",
    roleRule: "PARTICIPANT",
    ownershipTarget: "OTHER_PARTICIPANT",
    buildPath: (ids) => `/api/goals/${ids.bGoalId}/entries`,
    body: () => ({ entryDate: clock.todayBangkok(), value: 5 }),
  },
  {
    method: "get",
    pattern: "/api/goals/:id/entries",
    roleRule: "PARTICIPANT",
    ownershipTarget: "OTHER_PARTICIPANT",
    buildPath: (ids) => `/api/goals/${ids.bGoalId}/entries`,
  },
  {
    method: "patch",
    pattern: "/api/goals/:id/entries/:entryId",
    roleRule: "PARTICIPANT",
    ownershipTarget: "OTHER_PARTICIPANT",
    buildPath: (ids) => `/api/goals/${ids.bGoalId}/entries/${ids.bEntryId}`,
    body: () => ({ value: 9, reason: "Cross-user attempt", version: 0 }),
  },
  {
    method: "get",
    pattern: "/api/goals/:id/entries/:entryId/revisions",
    roleRule: "PARTICIPANT",
    ownershipTarget: "OTHER_PARTICIPANT",
    buildPath: (ids) => `/api/goals/${ids.bGoalId}/entries/${ids.bEntryId}/revisions`,
  },
  {
    method: "get",
    pattern: "/api/goals/:id/progress",
    roleRule: "PARTICIPANT",
    ownershipTarget: "OTHER_PARTICIPANT",
    buildPath: (ids) => `/api/goals/${ids.bGoalId}/progress`,
  },
  {
    method: "post",
    pattern: "/api/goals/:id/reminders",
    roleRule: "PARTICIPANT",
    ownershipTarget: "OTHER_PARTICIPANT",
    buildPath: (ids) => `/api/goals/${ids.bGoalId}/reminders`,
    body: () => ({ time: "09:00", days: ["MON"] }),
  },
  {
    method: "get",
    pattern: "/api/goals/:id/reminders",
    roleRule: "PARTICIPANT",
    ownershipTarget: "OTHER_PARTICIPANT",
    buildPath: (ids) => `/api/goals/${ids.bGoalId}/reminders`,
  },
  {
    method: "delete",
    pattern: "/api/goals/:id/reminders/:reminderId",
    roleRule: "PARTICIPANT",
    ownershipTarget: "OTHER_PARTICIPANT",
    buildPath: (ids) => `/api/goals/${ids.bGoalId}/reminders/${ids.bReminderId}`,
  },

  {
    method: "get",
    pattern: "/api/summaries",
    roleRule: "PARTICIPANT",
    buildPath: () => "/api/summaries?period=week",
  },
  {
    method: "get",
    pattern: "/api/reminders/today",
    roleRule: "PARTICIPANT",
    buildPath: () => "/api/reminders/today",
  },
];

function extractMountPrefix(regexp: RegExp): string {
  const src = regexp.source
    .replace(/^\^\\\/\?\(\?=\\\/\|\$\)/, "")
    .replace(/^\^\\/, "")
    .replace(/\\\/\?\(\?=\\\/\|\$\)$/, "")
    .replace(/\\\//g, "/");
  return src === "/" ? "" : src;
}

function collectRegisteredRoutes(router: { stack?: any[] }, prefix = ""): string[] {
  const routes: string[] = [];
  for (const layer of router.stack ?? []) {
    if (layer.route?.path) {
      const routePath = layer.route.path === "/" ? "" : layer.route.path;
      const fullPath = `${prefix}${routePath}` || "/";
      for (const [method, enabled] of Object.entries(layer.route.methods as Record<string, boolean>)) {
        if (enabled) routes.push(`${method.toUpperCase()} ${fullPath}`);
      }
    } else if (layer.name === "router" && layer.handle?.stack) {
      const mount = layer.regexp ? extractMountPrefix(layer.regexp) : "";
      routes.push(...collectRegisteredRoutes(layer.handle, `${prefix}${mount}`));
    }
  }
  return routes;
}

async function signIn(email: string): Promise<string> {
  const res = await request(app).post("/api/auth/login").send({ email, password: PASSWORD });
  const cookie = sessionCookie(res);
  if (!cookie) throw new Error(`Login failed for ${email}: ${res.status}`);
  return cookie;
}

async function snapshotDatabase() {
  const [templates, goals, entries, revisions, events, reminders, sessionCount] = await Promise.all([
    prisma.activityTemplate.findMany({ orderBy: { id: "asc" } }),
    prisma.goal.findMany({ orderBy: { id: "asc" } }),
    prisma.activityEntry.findMany({ orderBy: { id: "asc" } }),
    prisma.activityEntryRevision.findMany({ orderBy: { id: "asc" } }),
    prisma.goalEvent.findMany({ orderBy: { id: "asc" } }),
    prisma.reminder.findMany({ orderBy: { id: "asc" } }),
    prisma.session.count(),
  ]);
  return { templates, goals, entries, revisions, events, reminders, sessionCount };
}

describe("CC-05 Hardening (AC-64, AC-65)", () => {
  let participantACookie: string;
  let managerACookie: string;
  let managerAId: number;
  let routeIds: RouteIds;
  let aGoalId: number;

  beforeEach(async () => {
    await resetDatabase();
    const pA = await createUser({ email: "pa@example.test", password: PASSWORD, role: "PARTICIPANT", displayName: "P-A" });
    const pB = await createUser({ email: "pb@example.test", password: PASSWORD, role: "PARTICIPANT", displayName: "P-B" });
    const mA = await createUser({ email: "ma@example.test", password: PASSWORD, role: "PROGRAM_MANAGER", displayName: "M-A" });
    const mB = await createUser({ email: "mb@example.test", password: PASSWORD, role: "PROGRAM_MANAGER", displayName: "M-B" });
    managerAId = mA.id;

    const publishedTemplate = await prisma.activityTemplate.create({
      data: { name: "Reading", unit: "pages", minValue: 1, maxValue: 200, status: "PUBLISHED", createdById: mA.id },
    });

    const bDraftTemplate = await prisma.activityTemplate.create({
      data: { name: "B Draft", unit: "min", minValue: 1, maxValue: 120, status: "DRAFT", createdById: mB.id },
    });

    const today = clock.todayBangkok();
    const aGoal = await prisma.goal.create({
      data: { participantId: pA.id, templateId: publishedTemplate.id, dailyTarget: 10, status: "ACTIVE" },
    });
    aGoalId = aGoal.id;

    const bGoal = await prisma.goal.create({
      data: { participantId: pB.id, templateId: publishedTemplate.id, dailyTarget: 15, status: "ACTIVE" },
    });
    const bEntry = await prisma.activityEntry.create({
      data: { goalId: bGoal.id, entryDate: today, value: 12 },
    });
    const bReminder = await prisma.reminder.create({
      data: { goalId: bGoal.id, time: "08:00", days: ["MON", "WED"] },
    });

    routeIds = {
      bTemplateId: bDraftTemplate.id,
      bGoalId: bGoal.id,
      bEntryId: bEntry.id,
      bReminderId: bReminder.id,
    };

    participantACookie = await signIn("pa@example.test");
    managerACookie = await signIn("ma@example.test");
  });

  it("TEST-64 (AC-64): every registered endpoint is in the matrix and enforces 401, 403 and 404 without mutating data", async () => {
    const registered = collectRegisteredRoutes((app as any)._router);
    const matrixKeys = new Set(PROTECTED_MATRIX.map((r) => `${r.method.toUpperCase()} ${r.pattern}`));

    expect(matrixKeys.size).toBe(21);
    for (const route of registered) {
      const covered = PUBLIC_ROUTES.has(route) || TEST_ONLY_ROUTES.has(route) || matrixKeys.has(route);
      expect(covered, `Route missing from CC-05 matrix: ${route}`).toBe(true);
    }
    for (const expected of matrixKeys) {
      expect(registered, `Matrix route not registered on app: ${expected}`).toContain(expected);
    }

    const before = await snapshotDatabase();

    for (const spec of PROTECTED_MATRIX) {
      const path = spec.buildPath(routeIds);
      const sendBody = spec.body?.();

      // 1. Unauthenticated -> 401
      const unauthReq = request(app)[spec.method](path);
      const unauthRes = sendBody ? await unauthReq.send(sendBody) : await unauthReq;
      expect(unauthRes.status, `401 check ${spec.method.toUpperCase()} ${spec.pattern}`).toBe(401);
      expect(unauthRes.body.error?.code).toBe("UNAUTHENTICATED");

      // 2. Wrong role -> 403 (where role rule applies)
      if (spec.roleRule === "PARTICIPANT") {
        const req = request(app)[spec.method](path).set("Cookie", managerACookie);
        const res = sendBody ? await req.send(sendBody) : await req;
        expect(res.status, `403 check (manager) ${spec.method.toUpperCase()} ${spec.pattern}`).toBe(403);
        expect(res.body.error?.code).toBe("FORBIDDEN");
      } else if (spec.roleRule === "PROGRAM_MANAGER") {
        const req = request(app)[spec.method](path).set("Cookie", participantACookie);
        const res = sendBody ? await req.send(sendBody) : await req;
        expect(res.status, `403 check (participant) ${spec.method.toUpperCase()} ${spec.pattern}`).toBe(403);
        expect(res.body.error?.code).toBe("FORBIDDEN");
      }

      // 3. Another owner's record -> 404 (where route takes an id)
      if (spec.ownershipTarget === "OTHER_PARTICIPANT") {
        const req = request(app)[spec.method](path).set("Cookie", participantACookie);
        const res = sendBody ? await req.send(sendBody) : await req;
        expect(res.status, `404 check (other participant) ${spec.method.toUpperCase()} ${spec.pattern}`).toBe(404);
        expect(res.body.error?.code).toBe("NOT_FOUND");
      } else if (spec.ownershipTarget === "OTHER_MANAGER") {
        const req = request(app)[spec.method](path).set("Cookie", managerACookie);
        const res = sendBody ? await req.send(sendBody) : await req;
        expect(res.status, `404 check (other manager) ${spec.method.toUpperCase()} ${spec.pattern}`).toBe(404);
        expect(res.body.error?.code).toBe("NOT_FOUND");
      }
    }

    const after = await snapshotDatabase();
    expect(after).toEqual(before);
  });

  it("TEST-65 (AC-65): every error code added since Sprint 1 returns the shared error body with no stack, SQL or file path", async () => {
    const today = clock.todayBangkok();
    const lockedDate = addDays(today, -7);

    // Prepare records on participant A to trigger all 8 AC-65 error codes
    const recentEntryRes = await request(app)
      .post(`/api/goals/${aGoalId}/entries`)
      .set("Cookie", participantACookie)
      .send({ entryDate: today, value: 10, note: "initial" });
    expect(recentEntryRes.status).toBe(201);
    const recentEntryId = recentEntryRes.body.entry.id as number;

    // Bump version to 1 so version 0 becomes stale
    const bumpRes = await request(app)
      .patch(`/api/goals/${aGoalId}/entries/${recentEntryId}`)
      .set("Cookie", participantACookie)
      .send({ value: 12, note: "initial", reason: "Bump version", version: 0 });
    expect(bumpRes.status).toBe(200);

    // Locked entry (dated today - 7)
    const lockedEntry = await prisma.activityEntry.create({
      data: { goalId: aGoalId, entryDate: lockedDate, value: 5 },
    });

    // 3 reminders on aGoalId to test REMINDER_LIMIT and DUPLICATE_REMINDER
    for (const time of ["07:00", "12:00", "20:00"]) {
      const remRes = await request(app)
        .post(`/api/goals/${aGoalId}/reminders`)
        .set("Cookie", participantACookie)
        .send({ time, days: ["MON"] });
      expect(remRes.status).toBe(201);
    }

    // Paused goal (separate template) for GOAL_NOT_ACTIVE, INVALID_STATUS_CHANGE, and DUPLICATE_REMINDER
    const t2 = await prisma.activityTemplate.create({
      data: { name: "Running", unit: "min", minValue: 1, maxValue: 180, status: "PUBLISHED", createdById: managerAId },
    });
    const pausedGoalRes = await request(app)
      .post("/api/goals")
      .set("Cookie", participantACookie)
      .send({ templateId: t2.id, dailyTarget: 30 });
    expect(pausedGoalRes.status).toBe(201);
    const pausedGoalId = pausedGoalRes.body.goal.id as number;
    expect(
      (
        await request(app)
          .patch(`/api/goals/${pausedGoalId}/status`)
          .set("Cookie", participantACookie)
          .send({ status: "PAUSED" })
      ).status
    ).toBe(200);
    expect(
      (
        await request(app)
          .post(`/api/goals/${pausedGoalId}/reminders`)
          .set("Cookie", participantACookie)
          .send({ time: "08:00", days: ["MON"] })
      ).status
    ).toBe(201);

    // Archived goal (3rd template) for GOAL_ARCHIVED
    const t3 = await prisma.activityTemplate.create({
      data: { name: "Meditation", unit: "min", minValue: 1, maxValue: 60, status: "PUBLISHED", createdById: managerAId },
    });
    const archivedGoalRes = await request(app)
      .post("/api/goals")
      .set("Cookie", participantACookie)
      .send({ templateId: t3.id, dailyTarget: 10 });
    expect(archivedGoalRes.status).toBe(201);
    const archivedGoalId = archivedGoalRes.body.goal.id as number;
    expect(
      (
        await request(app)
          .patch(`/api/goals/${archivedGoalId}/status`)
          .set("Cookie", participantACookie)
          .send({ status: "ARCHIVED" })
      ).status
    ).toBe(200);

    const checks: Array<{ code: string; status: number; res: request.Response }> = [
      {
        code: "ENTRY_LOCKED",
        status: 422,
        res: await request(app)
          .patch(`/api/goals/${aGoalId}/entries/${lockedEntry.id}`)
          .set("Cookie", participantACookie)
          .send({ value: 8, reason: "Too old", version: 0 }),
      },
      {
        code: "STALE_ENTRY",
        status: 409,
        res: await request(app)
          .patch(`/api/goals/${aGoalId}/entries/${recentEntryId}`)
          .set("Cookie", participantACookie)
          .send({ value: 15, reason: "Stale version", version: 0 }),
      },
      {
        code: "NO_CHANGE",
        status: 422,
        res: await request(app)
          .patch(`/api/goals/${aGoalId}/entries/${recentEntryId}`)
          .set("Cookie", participantACookie)
          .send({ value: 12, note: "initial", reason: "Nothing changed", version: 1 }),
      },
      {
        code: "GOAL_NOT_ACTIVE",
        status: 409,
        res: await request(app)
          .post(`/api/goals/${pausedGoalId}/entries`)
          .set("Cookie", participantACookie)
          .send({ entryDate: today, value: 15 }),
      },
      {
        code: "GOAL_ARCHIVED",
        status: 409,
        res: await request(app)
          .patch(`/api/goals/${archivedGoalId}`)
          .set("Cookie", participantACookie)
          .send({ dailyTarget: 20 }),
      },
      {
        code: "INVALID_STATUS_CHANGE",
        status: 409,
        res: await request(app)
          .patch(`/api/goals/${pausedGoalId}/status`)
          .set("Cookie", participantACookie)
          .send({ status: "PAUSED" }),
      },
      {
        code: "REMINDER_LIMIT",
        status: 422,
        res: await request(app)
          .post(`/api/goals/${aGoalId}/reminders`)
          .set("Cookie", participantACookie)
          .send({ time: "21:00", days: ["TUE"] }),
      },
      {
        code: "DUPLICATE_REMINDER",
        status: 409,
        res: await request(app)
          .post(`/api/goals/${pausedGoalId}/reminders`)
          .set("Cookie", participantACookie)
          .send({ time: "08:00", days: ["FRI"] }),
      },
    ];

    for (const { code, status, res } of checks) {
      expect(res.status, code).toBe(status);
      expect(Object.keys(res.body), code).toEqual(["error"]);
      const errorKeys = Object.keys(res.body.error).filter((k) => k !== "details").sort();
      expect(errorKeys, code).toEqual(["code", "message"]);
      expect(res.body.error.code, code).toBe(code);
      expect(typeof res.body.error.message, code).toBe("string");
      expect(res.body.error.message.length, code).toBeGreaterThan(0);

      const raw = res.text.toLowerCase();
      for (const leak of ["stack", "    at ", "prisma", "p20", "select ", "update ", "insert ", "/src/", "\\src\\", ".ts:"]) {
        expect(raw, `${code} leaked "${leak}"`).not.toContain(leak);
      }
    }
  });
});
