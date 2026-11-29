import { test, expect, type Page } from "@playwright/test";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { prisma } from "../server/src/lib/prisma.js";

// TEST-E2E-S3 — Sprint 3 journey in the browser (F-09 reminders): docs/sprints/sprint-3/F-09-reminders.md v1.1 §6.
// Dedicated synthetic accounts reuse the seed password hashes.
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../server/.env") });

const PARTICIPANT_PASSWORD = process.env.SEED_PARTICIPANT_PASSWORD;
if (!PARTICIPANT_PASSWORD) throw new Error("Missing SEED_PARTICIPANT_PASSWORD in environment.");

const MANAGER_EMAIL = "e2e-s3-manager@example.test";
const PARTICIPANT_EMAIL = "e2e-s3-participant@example.test";
const TEMPLATE_NAME = "E2E S3 Reading";

// Today's weekday in Asia/Bangkok as the checkbox label (Mon..Sun)
const bangkokWeekday = () => new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Bangkok", weekday: "short" }).format(new Date());

async function signIn(page: Page, email: string, password: string) {
  await page.goto("/");
  await page.fill("#signin-email", email);
  await page.fill("#signin-password", password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

async function cleanUp(managerId?: number, participantId?: number) {
  if (participantId) {
    await prisma.goal.deleteMany({ where: { participantId } }); // reminders, events and entries cascade
    await prisma.session.deleteMany({ where: { userId: participantId } });
  }
  if (managerId) await prisma.activityTemplate.deleteMany({ where: { createdById: managerId, name: TEMPLATE_NAME } });
}

test.describe("Sprint 3 journey: reminders and today's schedule", () => {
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
        create: { email: MANAGER_EMAIL, passwordHash: seedManager.passwordHash, displayName: "S3 Manager", role: "PROGRAM_MANAGER" },
      })
    ).id;
    participantId = (
      await prisma.user.upsert({
        where: { email: PARTICIPANT_EMAIL },
        update: { passwordHash: seedParticipant.passwordHash },
        create: { email: PARTICIPANT_EMAIL, passwordHash: seedParticipant.passwordHash, displayName: "S3 Participant", role: "PARTICIPANT" },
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

  test("TEST-E2E-S3: add two reminders for today, a duplicate time is refused, today's schedule survives a reload", async ({ page }) => {
    const weekday = bangkokWeekday();
    await signIn(page, PARTICIPANT_EMAIL, PARTICIPANT_PASSWORD!);

    const templateCard = page.locator(".card").filter({ hasText: TEMPLATE_NAME });
    await templateCard.getByRole("button", { name: "Set goal" }).click();
    await templateCard.getByLabel(/Daily target/i).fill("10");
    await templateCard.getByRole("button", { name: "Save goal" }).click();
    await expect(templateCard.getByText("Goal saved.")).toBeVisible();

    await page.getByRole("button", { name: "Goals" }).click();
    const card = page.locator(".card", { has: page.getByRole("heading", { name: TEMPLATE_NAME }) });

    for (const time of ["20:00", "07:30"]) {
      await card.getByLabel("Reminder time").fill(time);
      await card.getByRole("checkbox", { name: weekday, exact: true }).check();
      await card.getByRole("button", { name: "Add reminder" }).click();
      await expect(card.getByText(`${time} · ${weekday}`)).toBeVisible();
    }

    // The same time again is refused (409) and the message stays in the card
    await card.getByLabel("Reminder time").fill("07:30");
    await card.getByRole("checkbox", { name: weekday, exact: true }).check();
    await card.getByRole("button", { name: "Add reminder" }).click();
    await expect(card.getByText("This goal already has a reminder at that time.")).toBeVisible();

    await page.reload();
    await page.getByRole("button", { name: "Goals" }).click();
    const schedule = page.getByRole("region", { name: "Today's schedule" });
    await expect(schedule.getByRole("listitem")).toHaveText([`07:30 · ${TEMPLATE_NAME}`, `20:00 · ${TEMPLATE_NAME}`]);
    await expect(schedule.getByText("Reminders are shown in the app only — nothing is sent.")).toBeVisible();
    const again = page.locator(".card", { has: page.getByRole("heading", { name: TEMPLATE_NAME }) });
    await expect(again.getByText(`07:30 · ${weekday}`)).toBeVisible();
    await expect(again.getByText(`20:00 · ${weekday}`)).toBeVisible();
  });
});
