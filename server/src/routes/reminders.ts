import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { clock } from "../lib/clock.js";
import { requireAuth, requireRole } from "../middlewares/auth.js";
import { AppError } from "../middlewares/error-handler.js";
import { isDbId } from "../lib/db-id.js";

// F-09 Reminder schedule placeholders — docs/sprints/sprint-3/F-09-reminders.md §1.3, §1.4 (AC-58..AC-63).
// BR-12: reminders are stored and shown only. Nothing is sent and nothing is scheduled on the server.

export const DAY_CODES = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"] as const;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const MAX_REMINDERS = 3;

const reminderSelect = { id: true, goalId: true, time: true, days: true, createdAt: true } as const;

const goalNotFound = () => new AppError(404, "NOT_FOUND", "Goal not found.");
const reminderNotFound = () => new AppError(404, "NOT_FOUND", "Reminder not found.");
const goalArchived = () => new AppError(409, "GOAL_ARCHIVED", "An archived goal cannot be changed.");
const duplicateReminder = () =>
  new AppError(409, "DUPLICATE_REMINDER", "This goal already has a reminder at that time.");

// Step 3: the goal exists and belongs to the caller (404 otherwise, ids outside INT4 too).
async function findOwnGoal(userId: number, rawId: string) {
  const id = Number(rawId);
  if (!isDbId(id)) throw goalNotFound();
  const goal = await prisma.goal.findFirst({ where: { id, participantId: userId }, select: { id: true, status: true } });
  if (!goal) throw goalNotFound();
  return goal;
}

// Step 4 (BR-16): time HH:MM 00:00-23:59; days a non-empty list of the 7 codes without repeats, stored in canonical order.
function parseReminder(body: unknown): { time: string; days: string[] } {
  const { time, days } = (body ?? {}) as { time?: unknown; days?: unknown };
  const details: Array<{ field: string; message: string }> = [];
  if (typeof time !== "string" || !TIME_PATTERN.test(time)) {
    details.push({ field: "time", message: "Must be a time from 00:00 to 23:59 (HH:MM)" });
  }
  const validDays =
    Array.isArray(days) &&
    days.length > 0 &&
    days.every((d) => typeof d === "string" && (DAY_CODES as readonly string[]).includes(d)) &&
    new Set(days).size === days.length;
  if (!validDays) {
    details.push({ field: "days", message: "Choose one or more days: MON, TUE, WED, THU, FRI, SAT, SUN, each once" });
  }
  if (details.length > 0) throw new AppError(422, "VALIDATION_ERROR", "Invalid reminder.", details);
  const chosen = days as string[];
  return { time: time as string, days: DAY_CODES.filter((code) => chosen.includes(code)) };
}

// Today's weekday code in Asia/Bangkok (NFR-09): the calendar day from the clock, read as a UTC date.
export function bangkokWeekdayCode(): (typeof DAY_CODES)[number] {
  const [y, m, d] = clock.todayBangkok().split("-").map(Number);
  const sundayFirst = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return DAY_CODES[(sundayFirst + 6) % 7];
}

// Mounted inside goalsRouter, so steps 1-2 (signed in, PARTICIPANT) are already checked by its guard.
export const goalRemindersRouter = Router();

// POST /api/goals/:id/reminders (AC-58..AC-60)
goalRemindersRouter.post("/:id/reminders", async (req, res, next) => {
  try {
    const goal = await findOwnGoal(req.user!.id, req.params.id);
    const { time, days } = parseReminder(req.body);
    if (goal.status === "ARCHIVED") throw goalArchived(); // step 5

    try {
      const reminder = await prisma.$transaction(async (tx) => {
        // Lock the goal row so simultaneous adds are counted one after the other (never a 4th reminder).
        await tx.$queryRaw`SELECT "id" FROM "goals" WHERE "id" = ${goal.id} FOR UPDATE`;
        const current = await tx.goal.findUniqueOrThrow({ where: { id: goal.id }, select: { status: true } });
        if (current.status === "ARCHIVED") throw goalArchived(); // archived in the meantime
        const existing = await tx.reminder.findMany({ where: { goalId: goal.id }, select: { time: true } });
        if (existing.length >= MAX_REMINDERS) {
          throw new AppError(422, "REMINDER_LIMIT", "A goal can have at most 3 reminders."); // step 6
        }
        if (existing.some((r) => r.time === time)) throw duplicateReminder(); // step 7
        return tx.reminder.create({ data: { goalId: goal.id, time, days, createdAt: clock.now() }, select: reminderSelect });
      });
      res.status(201).json({ reminder });
    } catch (err) {
      // The unique index (goalId, time) decides a race on the same time.
      if ((err as { code?: string }).code === "P2002") throw duplicateReminder();
      throw err;
    }
  } catch (err) {
    next(err);
  }
});

// GET /api/goals/:id/reminders — sorted by time; also for paused and archived goals
goalRemindersRouter.get("/:id/reminders", async (req, res, next) => {
  try {
    const goal = await findOwnGoal(req.user!.id, req.params.id);
    const reminders = await prisma.reminder.findMany({
      where: { goalId: goal.id },
      orderBy: { time: "asc" },
      select: reminderSelect,
    });
    res.status(200).json({ reminders });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/goals/:id/reminders/:reminderId (AC-61): goal 404 → reminder 404 → archived 409 (404 before 409)
goalRemindersRouter.delete("/:id/reminders/:reminderId", async (req, res, next) => {
  try {
    const goal = await findOwnGoal(req.user!.id, req.params.id);
    const reminderId = Number(req.params.reminderId);
    if (!isDbId(reminderId)) throw reminderNotFound();
    const reminder = await prisma.reminder.findFirst({ where: { id: reminderId, goalId: goal.id }, select: { id: true } });
    if (!reminder) throw reminderNotFound();
    if (goal.status === "ARCHIVED") throw goalArchived();
    const removed = await prisma.reminder.deleteMany({ where: { id: reminder.id, goal: { status: { not: "ARCHIVED" } } } });
    if (removed.count === 0) {
      // Archived (or already deleted) between the checks and the delete.
      const still = await prisma.reminder.findUnique({ where: { id: reminder.id }, select: { id: true } });
      throw still ? goalArchived() : reminderNotFound();
    }
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

// GET /api/reminders/today (AC-62): the caller's ACTIVE goals, today's Asia/Bangkok weekday, by time then goal
export const remindersRouter = Router();
remindersRouter.use(requireAuth, requireRole("PARTICIPANT"));

remindersRouter.get("/today", async (req, res, next) => {
  try {
    const rows = await prisma.reminder.findMany({
      where: { days: { has: bangkokWeekdayCode() }, goal: { participantId: req.user!.id, status: "ACTIVE" } },
      orderBy: [{ time: "asc" }, { goalId: "asc" }],
      select: { id: true, time: true, goalId: true, goal: { select: { template: { select: { name: true } } } } },
    });
    res.status(200).json({
      reminders: rows.map((r) => ({ reminderId: r.id, time: r.time, goalId: r.goalId, templateName: r.goal.template.name })),
    });
  } catch (err) {
    next(err);
  }
});
