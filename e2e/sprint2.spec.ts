import { test, expect, type Page } from "@playwright/test";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { prisma } from "../server/src/lib/prisma.js";

// TEST-E2E-S2 — Sprint 2 journey in the browser (F-06, F-07, F-08):
// docs/sprints/sprint-2/F-08-summaries.md v1.1 §6. Dedicated synthetic accounts reuse the seed password hashes.
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../server/.env") });

const PARTICIPANT_PASSWORD = process.env.SEED_PARTICIPANT_PASSWORD;
if (!PARTICIPANT_PASSWORD) throw new Error("Missing SEED_PARTICIPANT_PASSWORD in environment.");

const MANAGER_EMAIL = "e2e-s2-manager@example.test";
const PARTICIPANT_EMAIL = "e2e-s2-participant@example.test";
const TEMPLATE_NAME = "E2E S2 Reading";

const bangkokToday = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

async function signIn(page: Page, email: string, password: string) {
  await page.goto("/");
  await page.fill("#signin-email", email);
  await page.fill("#signin-password", password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

async function cleanUp(managerId?: number, participantId?: number) {
  if (participantId) {
    await prisma.goal.deleteMany({ where: { participantId } }); // events and entries cascade
    await prisma.session.deleteMany({ where: { userId: participantId } });
  }
  if (managerId) await prisma.activityTemplate.deleteMany({ where: { createdById: managerId, name: TEMPLATE_NAME } });
}

test.describe("Sprint 2 journey: goal changes, history, streak and summary", () => {
  let managerId: number;
  let participantId: number;

  test.beforeAll(async () => {
    const seedManager = await prisma.user.findUnique({ where: { email: "manager@example.test" } });
    const seedParticipant = await prisma.user.findUnique({ where: { email: "participant@example.test" } });
    if (!seedManager || !seedParticipant) throw new Error("Seed users not found. Run 'npm run seed' first.");
    managerId = (
      await prisma.user.upsert({
        where: { email: MANAGER_EMAIL },
        update: { passwordHash: seedManager.passwordHash },
        create: { email: MANAGER_EMAIL, passwordHash: seedManager.passwordHash, displayName: "S2 Manager", role: "PROGRAM_MANAGER" },
      })
    ).id;
    participantId = (
      await prisma.user.upsert({
        where: { email: PARTICIPANT_EMAIL },
        update: { passwordHash: seedParticipant.passwordHash },
        create: { email: PARTICIPANT_EMAIL, passwordHash: seedParticipant.passwordHash, displayName: "S2 Participant", role: "PARTICIPANT" },
      })
    ).id;
    await cleanUp(managerId, participantId);
    await prisma.activityTemplate.create({
      data: { name: TEMPLATE_NAME, unit: "pages", minValue: 0, maxValue: 50, status: "PUBLISHED", createdById: managerId },
    });
  });

  test.afterAll(async () => {
    await cleanUp(managerId, participantId);
    for (const id of [participantId, managerId]) {
      if (id) {
        await prisma.session.deleteMany({ where: { userId: id } });
        await prisma.user.delete({ where: { id } }).catch(() => {});
      }
    }
    await prisma.$disconnect();
  });

  test("TEST-E2E-S2: set a goal, log, change the target, pause and resume, history and summary survive a reload", async ({ page }) => {
    const today = bangkokToday();
    await signIn(page, PARTICIPANT_EMAIL, PARTICIPANT_PASSWORD!);

    const templateCard = page.locator(".card").filter({ hasText: TEMPLATE_NAME });
    await templateCard.getByRole("button", { name: "Set goal" }).click();
    await templateCard.getByLabel(/Daily target/i).fill("10");
    await templateCard.getByRole("button", { name: "Save goal" }).click();
    await expect(templateCard.getByText("Goal saved.")).toBeVisible();

    await page.getByRole("button", { name: "Goals" }).click();
    const card = page.locator(".card", { has: page.getByRole("heading", { name: TEMPLATE_NAME }) });
    await card.getByLabel("Amount (pages)").fill("10");
    await card.getByRole("button", { name: "Save entry" }).click();
    await expect(card.getByText("Entry saved.")).toBeVisible();

    // F-06: a target change applies from today, so today's 10 pages are now judged against 20.
    await card.getByRole("button", { name: "Change target" }).click();
    await card.getByLabel("New daily target (pages)").fill("20");
    await card.getByRole("button", { name: "Save target" }).click();
    await expect(card.getByText("Target updated.")).toBeVisible();
    await expect(card.getByText("Daily target: 20 pages")).toBeVisible();
    await expect(card.getByText("50%")).toBeVisible();

    await card.getByRole("button", { name: "Pause" }).click();
    await expect(card.getByText("This goal is paused. Resume it to record activity.")).toBeVisible();
    await expect(card.getByText("PAUSED", { exact: true })).toBeVisible();
    await card.getByRole("button", { name: "Resume" }).click();
    await expect(card.getByRole("button", { name: "Save entry" })).toBeVisible();

    // F-07: the history shows the change; today (10 of 20) is not achieved.
    await card.getByRole("button", { name: "Goal history" }).click();
    await expect(card.getByText(`Target changed to 20 pages — ${today}`)).toBeVisible();
    await expect(card.getByText(/Current streak: 0 days/)).toBeVisible();

    // F-08: the Summary card is loaded with the page, so read it after a reload: today is an active, logged,
    // not achieved day (10 of 20).
    await page.reload();
    await page.getByRole("button", { name: "Goals" }).click();
    const again = page.locator(".card", { has: page.getByRole("heading", { name: TEMPLATE_NAME }) });
    await expect(again.getByText("Daily target: 20 pages")).toBeVisible();
    await expect(again.getByText("ACTIVE", { exact: true })).toBeVisible();
    const summary = page.locator(".card").filter({ hasText: "Overall:" });
    await expect(summary.getByText(TEMPLATE_NAME)).toBeVisible();
    await expect(summary.getByText("achieved 0 of 1 days")).toBeVisible();
    await expect(summary.getByText("Overall: 0 of 1 active days achieved (0%)")).toBeVisible();
  });
});
