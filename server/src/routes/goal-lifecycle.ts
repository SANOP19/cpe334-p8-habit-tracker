import { Router } from "express";
import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { clock } from "../lib/clock.js";
import { AppError } from "../middlewares/error-handler.js";
import { isDbId } from "../lib/db-id.js";
import { bangkokDayOf, targetOn } from "../lib/goal-timeline.js";
import { percentOf } from "../lib/progress.js";
import { addDays, calculateStreak } from "../lib/streak.js";

// F-06 Goal revision, pause and archive — docs/sprints/sprint-2/F-06-goal-lifecycle.md §1.3, §1.4 (AC-40..AC-47).
// Mounted inside goalsRouter, so steps 1-2 (signed in, PARTICIPANT) are already checked by its guard.
export const goalLifecycleRouter = Router();

const goalSelect = {
  id: true,
  templateId: true,
  dailyTarget: true,
  status: true,
  createdAt: true,
  template: { select: { id: true, name: true, unit: true, minValue: true, maxValue: true } },
} as const;

const STATUSES = ["ACTIVE", "PAUSED", "ARCHIVED"] as const;
type GoalStatus = (typeof STATUSES)[number];

const isFiniteNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const goalNotFound = () => new AppError(404, "NOT_FOUND", "Goal not found.");
const goalArchived = () => new AppError(409, "GOAL_ARCHIVED", "An archived goal cannot be changed.");
const duplicateGoal = () =>
  new AppError(409, "DUPLICATE_ACTIVE_GOAL", "You already have an active goal for this activity.");

// Step 3: the goal exists and belongs to the caller (404 otherwise — BR-05, D-10; ids outside INT4 too).
async function findOwnGoal(userId: number, rawId: string) {
  const id = Number(rawId);
  if (!isDbId(id)) throw goalNotFound();
  const goal = await prisma.goal.findFirst({ where: { id, participantId: userId }, include: { template: true } });
  if (!goal) throw goalNotFound();
  return goal;
}

// A goal saved before the goal_events migration ran (or by the previous image after a rollback) has no events.
// Before its first change it gets the CREATED event the backfill would have given it, so earlier days keep
// the target they had (AC-47). The date is never later than today or its first entry.
async function ensureCreatedEvent(
  tx: Prisma.TransactionClient,
  goal: { id: number; dailyTarget: number; createdAt: Date },
  today: string,
) {
  // Lock the goal row first: a second request for the same goal waits here, then sees the event the first
  // request stored, so a goal never gets two CREATED events (review of PR #121, TEST-47c).
  await tx.$queryRaw`SELECT "id" FROM "goals" WHERE "id" = ${goal.id} FOR UPDATE`;
  const existing = await tx.goalEvent.count({ where: { goalId: goal.id } });
  if (existing > 0) return;
  const firstEntry = await tx.activityEntry.findFirst({
    where: { goalId: goal.id },
    orderBy: { entryDate: "asc" },
    select: { entryDate: true },
  });
  const candidates = [bangkokDayOf(goal.createdAt), today, ...(firstEntry ? [firstEntry.entryDate] : [])];
  const effectiveDate = candidates.reduce((min, d) => (d < min ? d : min));
  await tx.goalEvent.create({
    data: { goalId: goal.id, type: "CREATED", dailyTarget: goal.dailyTarget, effectiveDate, createdAt: goal.createdAt },
  });
}

// PATCH /api/goals/:id — change the daily target (FR-10, BR-10, BR-08; AC-40, AC-41)
goalLifecycleRouter.patch("/:id", async (req, res, next) => {
  try {
    const goal = await findOwnGoal(req.user!.id, req.params.id);

    // Step 4: body
    const { dailyTarget } = (req.body ?? {}) as { dailyTarget?: unknown };
    if (!isFiniteNumber(dailyTarget)) {
      throw new AppError(422, "VALIDATION_ERROR", "Enter a daily target.", [
        { field: "dailyTarget", message: "Must be a number" },
      ]);
    }

    // Step 5: archived goals are final (BR-14)
    if (goal.status === "ARCHIVED") throw goalArchived();

    // Step 6: BR-08 — positive and inside the template range (same message as F-03)
    const { minValue, maxValue, unit } = goal.template;
    if (dailyTarget <= 0 || dailyTarget < minValue || dailyTarget > maxValue) {
      throw new AppError(
        422,
        "TARGET_OUT_OF_RANGE",
        `Daily target must be greater than 0 and between ${minValue} and ${maxValue} ${unit}.`,
      );
    }

    // Same value: nothing to record (AC-41)
    if (dailyTarget === goal.dailyTarget) {
      const unchanged = await prisma.goal.findUniqueOrThrow({ where: { id: goal.id }, select: goalSelect });
      res.status(200).json({ goal: unchanged });
      return;
    }

    const today = clock.todayBangkok();
    const updated = await prisma.$transaction(async (tx) => {
      await ensureCreatedEvent(tx, goal, today);
      const changed = await tx.goal.updateMany({
        where: { id: goal.id, status: { not: "ARCHIVED" } },
        data: { dailyTarget },
      });
      if (changed.count === 0) throw goalArchived(); // archived in the meantime
      await tx.goalEvent.create({
        data: { goalId: goal.id, type: "TARGET_REVISED", dailyTarget, effectiveDate: today, createdAt: clock.now() },
      });
      return tx.goal.findUniqueOrThrow({ where: { id: goal.id }, select: goalSelect });
    });
    res.status(200).json({ goal: updated });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/goals/:id/status — pause, resume, archive (FR-10, BR-14, BR-09; AC-42, AC-43)
goalLifecycleRouter.patch("/:id/status", async (req, res, next) => {
  try {
    const goal = await findOwnGoal(req.user!.id, req.params.id);

    // Step 4: body
    const { status } = (req.body ?? {}) as { status?: unknown };
    if (typeof status !== "string" || !(STATUSES as readonly string[]).includes(status)) {
      throw new AppError(422, "VALIDATION_ERROR", "Choose a valid status.", [
        { field: "status", message: "Must be ACTIVE, PAUSED or ARCHIVED" },
      ]);
    }
    const next_ = status as GoalStatus;

    // Step 5: archived goals are final
    if (goal.status === "ARCHIVED") throw goalArchived();

    // Step 6: a real change
    if (goal.status === next_) {
      throw new AppError(409, "INVALID_STATUS_CHANGE", `The goal is already ${next_.toLowerCase()}.`);
    }

    // Step 7: resuming needs the template to be free (BR-09); the partial unique index decides races.
    if (next_ === "ACTIVE") {
      const other = await prisma.goal.findFirst({
        where: { participantId: req.user!.id, templateId: goal.templateId, status: "ACTIVE", id: { not: goal.id } },
        select: { id: true },
      });
      if (other) throw duplicateGoal();
    }

    const today = clock.todayBangkok();
    const type = next_ === "ACTIVE" ? "RESUMED" : next_;
    try {
      const updated = await prisma.$transaction(async (tx) => {
        await ensureCreatedEvent(tx, goal, today);
        const changed = await tx.goal.updateMany({ where: { id: goal.id, status: goal.status }, data: { status: next_ } });
        if (changed.count === 0) {
          // Changed by another request between the checks and the update.
          const latest = await tx.goal.findUniqueOrThrow({ where: { id: goal.id }, select: { status: true } });
          if (latest.status === "ARCHIVED") throw goalArchived();
          throw new AppError(409, "INVALID_STATUS_CHANGE", `The goal is already ${latest.status.toLowerCase()}.`);
        }
        await tx.goalEvent.create({
          data: { goalId: goal.id, type, dailyTarget: goal.dailyTarget, effectiveDate: today, createdAt: clock.now() },
        });
        return tx.goal.findUniqueOrThrow({ where: { id: goal.id }, select: goalSelect });
      });
      res.status(200).json({ goal: updated });
    } catch (err) {
      if ((err as { code?: string }).code === "P2002") throw duplicateGoal();
      throw err;
    }
  } catch (err) {
    next(err);
  }
});

// GET /api/goals/:id/history — goal history and streak (F-07, FR-11, FR-12, BR-11; AC-48..AC-52)
goalLifecycleRouter.get("/:id/history", async (req, res, next) => {
  try {
    const goal = await findOwnGoal(req.user!.id, req.params.id);

    const [rawEvents, entries] = await Promise.all([
      prisma.goalEvent.findMany({
        where: { goalId: goal.id },
        orderBy: [{ effectiveDate: "asc" }, { id: "asc" }],
      }),
      prisma.activityEntry.findMany({
        where: { goalId: goal.id },
        orderBy: { entryDate: "desc" },
      }),
    ]);

    const events =
      rawEvents.length > 0
        ? rawEvents
        : [
            {
              id: 0,
              type: "CREATED",
              dailyTarget: goal.dailyTarget,
              effectiveDate: bangkokDayOf(goal.createdAt),
              createdAt: goal.createdAt,
            },
          ];

    const today = clock.todayBangkok();
    const archiveEvent =
      goal.status === "ARCHIVED" ? [...events].reverse().find((e) => e.type === "ARCHIVED") : undefined;
    const asOf = archiveEvent ? addDays(archiveEvent.effectiveDate, -1) : today;

    const streak = calculateStreak(entries, events, asOf, today);

    const eventsDesc = [...events]
      .sort((a, b) =>
        a.effectiveDate === b.effectiveDate ? b.id - a.id : b.effectiveDate.localeCompare(a.effectiveDate),
      )
      .map((e) => ({
        type: e.type,
        dailyTarget: e.dailyTarget,
        effectiveDate: e.effectiveDate,
        createdAt: e.createdAt,
      }));

    const days = entries.map((e) => {
      const dailyTarget = targetOn(events, e.entryDate, goal.dailyTarget);
      return {
        entryId: e.id,
        entryDate: e.entryDate,
        value: e.value,
        note: e.note,
        dailyTarget,
        percent: percentOf(e.value, dailyTarget),
        achieved: e.value >= dailyTarget,
        version: e.version,
      };
    });

    res.status(200).json({
      history: {
        goalId: goal.id,
        status: goal.status,
        dailyTarget: goal.dailyTarget,
        unit: goal.template.unit,
        events: eventsDesc,
        days,
        streak,
      },
    });
  } catch (err) {
    next(err);
  }
});
