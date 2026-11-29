-- F-09 (Sprint 3, Issue #114): display-only reminders (docs/sprints/sprint-3/F-09-reminders.md §3).
-- Additive only: the previous application image does not read this table, so a rollback by image tag still works.

-- CreateTable
CREATE TABLE "reminders" (
    "id" SERIAL NOT NULL,
    "goalId" INTEGER NOT NULL,
    "time" TEXT NOT NULL,
    "days" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reminders_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "reminders_goalId_time_key" ON "reminders"("goalId", "time");

-- AddForeignKey
ALTER TABLE "reminders" ADD CONSTRAINT "reminders_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "goals"("id") ON DELETE CASCADE ON UPDATE CASCADE;
