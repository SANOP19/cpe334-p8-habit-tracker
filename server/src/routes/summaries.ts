import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { clock } from "../lib/clock.js";
import { requireAuth, requireRole } from "../middlewares/auth.js";
import { AppError } from "../middlewares/error-handler.js";
import { percentOf } from "../lib/progress.js";
import { bangkokDayOf, goalStartDate, statusOn, targetOn } from "../lib/goal-timeline.js";
import { addDays, periodBounds, type Period } from "../lib/periods.js";

// F-08 Weekly and monthly progress summaries — docs/sprints/sprint-2/F-08-summaries.md §1.2–§1.4 (AC-53..AC-57).
export const summariesRouter = Router();

// Steps 1-2 (SDS §5.3): signed in, and a participant — program managers never see participant data (BR-07).
summariesRouter.use(requireAuth, requireRole("PARTICIPANT"));

const isValidCalendarDate = (value: unknown): value is string => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
};

const rateOf = (achieved: number, active: number) => (active > 0 ? percentOf(achieved, active) : null);

// GET /api/summaries?period=week|month&date=YYYY-MM-DD
summariesRouter.get("/", async (req, res, next) => {
  try {
    // Step 3: query
    const { period, date } = req.query as { period?: unknown; date?: unknown };
    const details: Array<{ field: string; message: string }> = [];
    if (period !== "week" && period !== "month") details.push({ field: "period", message: "Must be week or month" });
    if (date !== undefined && !isValidCalendarDate(date)) {
      details.push({ field: "date", message: "Must be a valid date in YYYY-MM-DD format" });
    }
    if (details.length > 0) throw new AppError(422, "VALIDATION_ERROR", "Choose a valid period.", details);

    const today = clock.todayBangkok();
    const { start, end } = periodBounds(period as Period, (date as string | undefined) ?? today);

    // Only the caller's goals and entries are read (BR-05); newest goal first, like GET /api/goals.
    const goals = await prisma.goal.findMany({
      where: { participantId: req.user!.id },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: {
        id: true,
        status: true,
        dailyTarget: true,
        createdAt: true,
        template: { select: { name: true, unit: true } },
        events: { select: { id: true, type: true, dailyTarget: true, effectiveDate: true } },
        entries: { select: { entryDate: true, value: true } },
      },
    });

    const rows = [];
    let overallActive = 0;
    let overallAchieved = 0;
    for (const goal of goals) {
      const goalStart = goalStartDate(goal.events, goal.entries) ?? bangkokDayOf(goal.createdAt);
      if (goalStart > end) continue;

      const valueOn = new Map(goal.entries.map((e) => [e.entryDate, e.value]));
      let activeDays = 0;
      let loggedDays = 0;
      let achievedDays = 0;
      let totalValue = 0;
      const from = goalStart > start ? goalStart : start;
      const to = end < today ? end : today;
      for (let day = from; day <= to; day = addDays(day, 1)) {
        const value = valueOn.get(day);
        if (value !== undefined) {
          loggedDays += 1;
          totalValue += value;
        }
        // BR-11 day rule (F-07 §1.2): only ACTIVE days count; today only once it is logged.
        const active = statusOn(goal.events, day, goal.status) === "ACTIVE" && (day < today || value !== undefined);
        if (!active) continue;
        activeDays += 1;
        if (value !== undefined && value >= targetOn(goal.events, day, goal.dailyTarget)) achievedDays += 1; // BR-10
      }

      overallActive += activeDays;
      overallAchieved += achievedDays;
      rows.push({
        goalId: goal.id,
        templateName: goal.template.name,
        unit: goal.template.unit,
        status: goal.status,
        activeDays,
        loggedDays,
        achievedDays,
        completionRate: rateOf(achievedDays, activeDays),
        totalValue,
      });
    }

    res.status(200).json({
      summary: {
        period,
        start,
        end,
        goals: rows,
        overall: { activeDays: overallActive, achievedDays: overallAchieved, completionRate: rateOf(overallAchieved, overallActive) },
      },
    });
  } catch (err) {
    next(err);
  }
});
