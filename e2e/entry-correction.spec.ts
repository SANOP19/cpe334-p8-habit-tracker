import { test, expect, type Page } from "@playwright/test";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { prisma } from "../server/src/lib/prisma.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../server/.env") });

const MANAGER_PASSWORD = process.env.SEED_MANAGER_PASSWORD;
const PARTICIPANT_PASSWORD = process.env.SEED_PARTICIPANT_PASSWORD;
if (!MANAGER_PASSWORD || !PARTICIPANT_PASSWORD) {
  throw new Error("Missing SEED_MANAGER_PASSWORD or SEED_PARTICIPANT_PASSWORD in environment.");
}

const MANAGER_EMAIL = "e2e-l7-manager@example.test";
const PARTICIPANT_EMAIL = "e2e-l7-participant@example.test";
const TEMPLATE_NAME = "E2E L7 Correction";

const bangkokToday = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

async function signIn(page: Page, email: string, password: string) {
  await page.goto("/");
  await page.fill("#signin-email", email);
  await page.fill("#signin-password", password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test.describe("Lab 7 CR #99: entry correction UI and history", () => {
  let managerId: number;
  let participantId: number;

  test.beforeAll(async () => {
    const seedManager = await prisma.user.findUnique({ where: { email: "manager@example.test" } });
    const seedParticipant = await prisma.user.findUnique({ where: { email: "participant@example.test" } });
    if (!seedManager || !seedParticipant) throw new Error("Seed users not found. Run 'npm run seed' first.");

    const mgr = await prisma.user.upsert({
      where: { email: MANAGER_EMAIL },
      update: { passwordHash: seedManager.passwordHash, displayName: "L7 Manager" },
      create: { email: MANAGER_EMAIL, passwordHash: seedManager.passwordHash, displayName: "L7 Manager", role: "PROGRAM_MANAGER" },
    });
    managerId = mgr.id;

    const part = await prisma.user.upsert({
      where: { email: PARTICIPANT_EMAIL },
      update: { passwordHash: seedParticipant.passwordHash, displayName: "L7 Participant" },
      create: { email: PARTICIPANT_EMAIL, passwordHash: seedParticipant.passwordHash, displayName: "L7 Participant", role: "PARTICIPANT" },
    });
    participantId = part.id;

    await prisma.activityEntry.deleteMany({ where: { goal: { participantId } } });
    await prisma.goal.deleteMany({ where: { participantId } });
    await prisma.activityTemplate.deleteMany({
      where: { createdById: managerId, name: TEMPLATE_NAME },
    });

    const tpl = await prisma.activityTemplate.create({
      data: { name: TEMPLATE_NAME, unit: "pages", minValue: 0, maxValue: 50, status: "PUBLISHED", createdById: managerId },
    });

    await prisma.goal.create({ data: { participantId, templateId: tpl.id, dailyTarget: 10 } });
  });

  test.afterAll(async () => {
    if (participantId) {
      await prisma.activityEntry.deleteMany({ where: { goal: { participantId } } });
      await prisma.goal.deleteMany({ where: { participantId } });
      await prisma.session.deleteMany({ where: { userId: participantId } });
      await prisma.user.delete({ where: { id: participantId } }).catch(() => {});
    }
    if (managerId) {
      await prisma.activityTemplate.deleteMany({
        where: { createdById: managerId, name: TEMPLATE_NAME },
      });
      await prisma.session.deleteMany({ where: { userId: managerId } });
      await prisma.user.delete({ where: { id: managerId } }).catch(() => {});
    }
    await prisma.$disconnect();
  });

  test("TEST-E2E-L7: participant logs, corrects an entry, views history, and reload preserves it", async ({ page }) => {
    const today = bangkokToday();
    await signIn(page, PARTICIPANT_EMAIL, PARTICIPANT_PASSWORD);
    await page.getByRole("button", { name: "Goals" }).click();

    const card = page.locator(".card", { has: page.getByRole("heading", { name: TEMPLATE_NAME }) });
    await expect(card).toBeVisible();

    await card.getByLabel("Amount (pages)").fill("5");
    await card.getByRole("button", { name: "Save entry" }).click();
    await expect(card.getByText("Entry saved.")).toBeVisible();

    await card.getByRole("button", { name: `Edit entry ${today}` }).click();
    await card.getByLabel("Corrected amount (pages)").fill("10");
    await card.getByLabel("Reason for correction").fill("typo");
    await card.getByRole("button", { name: "Save correction" }).click();

    await expect(card.getByText("Entry updated.")).toBeVisible();
    await expect(card.getByText("100%")).toBeVisible();
    await expect(card.getByText("Achieved", { exact: true })).toBeVisible();
    await expect(card.getByText("Edited", { exact: true })).toBeVisible();

    await card.getByRole("button", { name: `History ${today}` }).click();
    await expect(card.getByText(/5 → 10/)).toBeVisible();
    await expect(card.getByText(/typo/)).toBeVisible();

    await page.reload();
    await page.getByRole("button", { name: "Goals" }).click();
    const reloadedCard = page.locator(".card", { has: page.getByRole("heading", { name: TEMPLATE_NAME }) });
    await expect(reloadedCard.getByText("Edited", { exact: true })).toBeVisible();
    await expect(reloadedCard.getByText("100%")).toBeVisible();
  });
});
