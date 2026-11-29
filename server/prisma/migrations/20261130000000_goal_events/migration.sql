-- F-06 (Sprint 2, Issue #111): goal events for target and status changes
-- (docs/sprints/sprint-2/F-06-goal-lifecycle.md §3). Additive only: goals.dailyTarget and goals.status keep the
-- current values, so the previous application image keeps working with this schema.

-- CreateEnum
CREATE TYPE "GoalEventType" AS ENUM ('CREATED', 'TARGET_REVISED', 'PAUSED', 'RESUMED', 'ARCHIVED');

-- CreateTable
CREATE TABLE "goal_events" (
    "id" SERIAL NOT NULL,
    "goalId" INTEGER NOT NULL,
    "type" "GoalEventType" NOT NULL,
    "dailyTarget" DOUBLE PRECISION NOT NULL,
    "effectiveDate" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "goal_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "goal_events_goalId_effectiveDate_idx" ON "goal_events"("goalId", "effectiveDate");

-- AddForeignKey
ALTER TABLE "goal_events" ADD CONSTRAINT "goal_events_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "goals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill (AC-47): one CREATED event per existing goal with its current target, dated by its creation day in
-- Asia/Bangkok ("createdAt" is stored in UTC without a time zone).
INSERT INTO "goal_events" ("goalId", "type", "dailyTarget", "effectiveDate", "createdAt") SELECT "id", 'CREATED', "dailyTarget", to_char(("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok', 'YYYY-MM-DD'), "createdAt" FROM "goals";
