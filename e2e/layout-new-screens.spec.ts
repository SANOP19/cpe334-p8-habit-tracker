import { test, expect, type Page, type Route } from "@playwright/test";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { prisma } from "../server/src/lib/prisma.js";

// TEST-66 (AC-66, NFR-07, A-05) — layout and states of the Sprint 2 and Sprint 3 screens at 375 px and 1280 px:
// docs/sprints/sprint-3/CC-05-hardening.md v1.1 §6, Issue #133. jsdom does not compute layout, so this needs a browser.
// States follow §4 of F-06 (goal controls), F-07 (Goal history), F-08 (Summary) and F-09 (Reminders, Today's schedule).
// Dedicated synthetic accounts reuse the seed password hashes; everything is removed afterwards.
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../server/.env") });

const PARTICIPANT_PASSWORD = process.env.SEED_PARTICIPANT_PASSWORD;
if (!PARTICIPANT_PASSWORD) throw new Error("Missing SEED_PARTICIPANT_PASSWORD in environment.");

const MANAGER_EMAIL = "e2e-cc05-manager@example.test";
const PARTICIPANT_EMAIL = "e2e-cc05-participant@example.test";
const ACTIVE_NAME = "E2E CC-05 Morning reading practice";
const PAUSED_NAME = "E2E CC-05 Evening stretching routine";
const ALL_DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
const WIDTHS = [375, 1280];
const SUMMARIES = /\/api\/summaries\?/;

const bangkokDay = (offsetDays = 0) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit" }).format(
    new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000),
  );

const SERVER_ERROR = { error: { code: "INTERNAL_ERROR", message: "Something went wrong. Please try again." } };

async function signInToGoals(page: Page) {
  await page.goto("/");
  await page.fill("#signin-email", PARTICIPANT_EMAIL);
  await page.fill("#signin-password", PARTICIPANT_PASSWORD!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByRole("button", { name: "Goals" }).click();
}

const goalCard = (page: Page, name: string) => page.locator(".card", { has: page.getByRole("heading", { name }) });
const summary = (page: Page) => page.locator('section[aria-labelledby="summary-heading"]');
const schedule = (page: Page) => page.getByRole("region", { name: "Today's schedule" });

// No sideways scroll, and no visible element of a goal card or of the two sections reaches past its right edge.
async function expectNoOverflow(page: Page, label: string) {
  const result = await page.evaluate(() => {
    const containers = [
      ...document.querySelectorAll<HTMLElement>(".card"),
      ...document.querySelectorAll<HTMLElement>("section[aria-labelledby]"),
    ];
    const outside: string[] = [];
    for (const container of containers) {
      const right = container.getBoundingClientRect().right;
      for (const el of container.querySelectorAll<HTMLElement>("*")) {
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        if (rect.right > right + 1) {
          outside.push(`${el.tagName.toLowerCase()}.${el.className} "${(el.textContent ?? "").slice(0, 40)}" ${rect.right} > ${right}`);
        }
      }
    }
    return {
      containers: containers.length,
      pageScrollWidth: document.documentElement.scrollWidth,
      viewportWidth: window.innerWidth,
      outside,
    };
  });
  expect(result.containers, label).toBeGreaterThan(0);
  expect(result.pageScrollWidth, `${label}: ${JSON.stringify(result)}`).toBeLessThanOrEqual(result.viewportWidth);
  expect(result.outside, label).toEqual([]);
}

// Holds matching GET requests until release(), so a loading state stays on screen.
async function holdRequests(page: Page, pattern: string | RegExp) {
  const held: Route[] = [];
  let open = false;
  await page.route(pattern, async (route) => {
    if (open || route.request().method() !== "GET") return route.fallback();
    held.push(route);
  });
  return async () => {
    open = true;
    await Promise.all(held.map((route) => route.fallback()));
    await page.unroute(pattern);
  };
}

test.describe.serial("TEST-66 (#133): new screens fit 375 px and 1280 px and show their states", () => {
  let managerId: number;
  let participantId: number;
  let activeGoalId: number;

  async function cleanUp() {
    if (participantId) {
      await prisma.goal.deleteMany({ where: { participantId } }); // reminders, events and entries cascade
      await prisma.session.deleteMany({ where: { userId: participantId } });
    }
    if (managerId) await prisma.activityTemplate.deleteMany({ where: { createdById: managerId } });
  }

  test.beforeAll(async () => {
    const seedManager = await prisma.user.findUnique({ where: { email: "manager@example.test" } });
    const seedParticipant = await prisma.user.findUnique({ where: { email: "participant@example.test" } });
    if (!seedManager || !seedParticipant) throw new Error("Seed users not found. Run 'npm run seed' first.");
    managerId = (
      await prisma.user.upsert({
        where: { email: MANAGER_EMAIL },
        update: { passwordHash: seedManager.passwordHash },
        create: { email: MANAGER_EMAIL, passwordHash: seedManager.passwordHash, displayName: "CC-05 Manager", role: "PROGRAM_MANAGER" },
      })
    ).id;
    participantId = (
      await prisma.user.upsert({
        where: { email: PARTICIPANT_EMAIL },
        update: { passwordHash: seedParticipant.passwordHash },
        create: { email: PARTICIPANT_EMAIL, passwordHash: seedParticipant.passwordHash, displayName: "CC-05 Participant", role: "PARTICIPANT" },
      })
    ).id;
    await cleanUp();

    const template = (name: string, unit: string) =>
      prisma.activityTemplate.create({
        data: { name, unit, minValue: 0, maxValue: 50, status: "PUBLISHED", createdById: managerId },
      });
    const reading = await template(ACTIVE_NAME, "pages");
    const stretching = await template(PAUSED_NAME, "minutes");

    // Active goal: entries, a target change in its history and a reminder on every day (so it is in today's schedule)
    const active = await prisma.goal.create({ data: { participantId, templateId: reading.id, dailyTarget: 20 } });
    activeGoalId = active.id;
    await prisma.goalEvent.createMany({
      data: [
        { goalId: active.id, type: "CREATED", dailyTarget: 10, effectiveDate: bangkokDay(-2) },
        { goalId: active.id, type: "TARGET_REVISED", dailyTarget: 20, effectiveDate: bangkokDay(-1) },
      ],
    });
    await prisma.activityEntry.createMany({
      data: [
        { goalId: active.id, entryDate: bangkokDay(-1), value: 12, note: "Chapter 3" },
        { goalId: active.id, entryDate: bangkokDay(0), value: 20 },
      ],
    });
    await prisma.reminder.create({ data: { goalId: active.id, time: "07:30", days: ALL_DAYS } });

    // Paused goal without entries (its history shows the empty text)
    const paused = await prisma.goal.create({ data: { participantId, templateId: stretching.id, dailyTarget: 15, status: "PAUSED" } });
    await prisma.goalEvent.createMany({
      data: [
        { goalId: paused.id, type: "CREATED", dailyTarget: 15, effectiveDate: bangkokDay(-2) },
        { goalId: paused.id, type: "PAUSED", dailyTarget: 15, effectiveDate: bangkokDay(-1) },
      ],
    });
  });

  test.afterAll(async () => {
    await cleanUp();
    for (const id of [participantId, managerId]) {
      if (id) {
        await prisma.session.deleteMany({ where: { userId: id } });
        await prisma.user.delete({ where: { id } }).catch(() => {});
      }
    }
    await prisma.$disconnect();
  });

  for (const width of WIDTHS) {
    test(`TEST-66 content at ${width} px: goal controls, Goal history, Summary, Reminders and Today's schedule`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await signInToGoals(page);

      const active = goalCard(page, ACTIVE_NAME);
      const paused = goalCard(page, PAUSED_NAME);
      await expect(summary(page).getByText(ACTIVE_NAME)).toBeVisible();
      await expect(summary(page).getByText(/^Overall: /)).toBeVisible();
      await expect(schedule(page).getByRole("listitem")).toHaveText([`07:30 · ${ACTIVE_NAME}`]);
      await expect(active.getByText("07:30 · Mon, Tue, Wed, Thu, Fri, Sat, Sun")).toBeVisible();
      for (const name of ["Change target", "Pause", "Archive"]) await expect(active.getByRole("button", { name })).toBeVisible();
      for (const name of ["Change target", "Resume", "Archive"]) await expect(paused.getByRole("button", { name })).toBeVisible();
      await expect(paused.getByText("This goal is paused. Resume it to record activity.")).toBeVisible();
      await expectNoOverflow(page, `controls ${width}px`);

      // Change target form open and both Goal history panels open
      await active.getByRole("button", { name: "Change target" }).click();
      await expect(active.getByLabel("New daily target (pages)")).toBeVisible();
      await active.getByRole("button", { name: "Goal history" }).click();
      await expect(active.getByText(`Target changed to 20 pages — ${bangkokDay(-1)}`)).toBeVisible();
      await expect(active.getByText(/^Current streak: /)).toBeVisible();
      await paused.getByRole("button", { name: "Goal history" }).click();
      await expect(paused.getByText(`Paused — ${bangkokDay(-1)}`)).toBeVisible();
      await expect(paused.getByText("No activity logged yet.")).toBeVisible(); // F-07 empty state
      await expectNoOverflow(page, `open panels ${width}px`);
    });

    test(`TEST-66 loading and saving states at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const releaseSummary = await holdRequests(page, SUMMARIES);
      const releaseToday = await holdRequests(page, "**/api/reminders/today");
      const releaseReminders = await holdRequests(page, "**/api/goals/*/reminders");
      const releaseHistory = await holdRequests(page, "**/api/goals/*/history");
      await signInToGoals(page);

      const active = goalCard(page, ACTIVE_NAME);
      await expect(summary(page).getByText("Loading summary...")).toBeVisible();
      await expect(schedule(page).getByText("Loading today's schedule...")).toBeVisible();
      await expect(active.getByText("Loading reminders...")).toBeVisible();
      await active.getByRole("button", { name: "Goal history" }).click();
      await expect(active.getByRole("status").filter({ hasText: "Loading history" })).toBeVisible();

      // Saving: the target request is held, then answered with a network failure so nothing is changed
      let saveRoute: Route | undefined;
      await page.route(`**/api/goals/${activeGoalId}`, async (route) => {
        if (route.request().method() !== "PATCH") return route.fallback();
        saveRoute = route;
      });
      await active.getByRole("button", { name: "Change target" }).click();
      await active.getByLabel("New daily target (pages)").fill("25");
      await active.getByRole("button", { name: "Save target" }).click();
      await expect(active.getByRole("status").filter({ hasText: "Saving target" })).toBeVisible();
      await expect(active.getByRole("button", { name: "Save target" })).toBeDisabled();
      await expectNoOverflow(page, `loading ${width}px`);

      await expect.poll(() => saveRoute !== undefined).toBe(true);
      await saveRoute!.abort();
      await expect(active.getByRole("alert")).toHaveText("Cannot reach the server. Check your connection and try again.");
      for (const release of [releaseSummary, releaseToday, releaseReminders, releaseHistory]) await release();
      await expect(summary(page).getByText(ACTIVE_NAME)).toBeVisible();
      await expect(schedule(page).getByRole("listitem")).toHaveText([`07:30 · ${ACTIVE_NAME}`]);
      expect((await prisma.goal.findUniqueOrThrow({ where: { id: activeGoalId } })).dailyTarget).toBe(20);
    });

    test(`TEST-66 empty states at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.route(SUMMARIES, async (route) => {
        const response = await route.fetch();
        const body = await response.json();
        await route.fulfill({ response, json: { summary: { ...body.summary, goals: [], overall: { activeDays: 0, achievedDays: 0, completionRate: null } } } });
      });
      await page.route("**/api/reminders/today", (route) => route.fulfill({ json: { reminders: [] } }));
      await signInToGoals(page);

      await expect(summary(page).getByText("No goals in this period.")).toBeVisible();
      await expect(schedule(page).getByText("No reminders today.")).toBeVisible();
      const paused = goalCard(page, PAUSED_NAME);
      await expect(paused.getByText("No reminders yet.")).toBeVisible();
      await paused.getByRole("button", { name: "Goal history" }).click();
      await expect(paused.getByText("No activity logged yet.")).toBeVisible();
      await expectNoOverflow(page, `empty ${width}px`);
    });

    test(`TEST-66 error states and server message at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const fail = (route: Route) =>
        route.request().method() === "GET" ? route.fulfill({ status: 500, json: SERVER_ERROR }) : route.fallback();
      await page.route(SUMMARIES, fail);
      await page.route("**/api/reminders/today", fail);
      await page.route("**/api/goals/*/reminders", fail);
      await page.route("**/api/goals/*/history", fail);
      await signInToGoals(page);

      const active = goalCard(page, ACTIVE_NAME);
      await expect(summary(page).getByText("The summary is not available right now.")).toBeVisible();
      await expect(schedule(page).getByText("Today's schedule is not available right now.")).toBeVisible();
      await expect(active.getByText("Reminders are not available right now.")).toBeVisible();
      await expect(active.getByRole("button", { name: "Add reminder" })).toBeVisible(); // the add form stays usable
      await active.getByRole("button", { name: "Goal history" }).click();
      await expect(active.getByRole("alert")).toHaveText(SERVER_ERROR.error.message);

      // Goal controls: the real server message (422 TARGET_OUT_OF_RANGE) in the card, value kept
      await active.getByRole("button", { name: "Change target" }).click();
      await active.getByLabel("New daily target (pages)").fill("999");
      await active.getByRole("button", { name: "Save target" }).click();
      await expect(active.getByText("Daily target must be greater than 0 and between 0 and 50 pages.")).toBeVisible();
      await expect(active.getByLabel("New daily target (pages)")).toHaveValue("999");
      await expectNoOverflow(page, `error ${width}px`);
    });
  }
});
