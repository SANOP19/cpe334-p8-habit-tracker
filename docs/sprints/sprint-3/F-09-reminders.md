# Feature Contract — F-09 Reminder Schedule Placeholders

| Version | Date | Author | Reviewer | Change |
|---|---|---|---|---|
| 1.0 | 2026-11-29 | Nara Kosiyaporn | Nitithorn Ketkaew | Contract written before implementation (D2-PR-2, Issue #110; implementation Issue #114, author Nitithorn Ketkaew) |
| 1.1 | 2026-11-29 | Nitithorn Ketkaew | Nara Kosiyaporn | Before implementation (Issue #114), so §7 holds (no existing test changes): **Today's schedule is a section region, not a `.card`**, below the Summary card — the Sprint 1 journey `e2e/journey.spec.ts` finds the goal card with `.card` filtered by the template name, which a schedule row "07:30 · Reading" in a `.card` would also match (the TEST-27 strict-mode failure of PR #124). **Loading and failure in Today's schedule and in the Reminders list are quiet text**, not `Loading` (`role="status"`) / `ErrorMessage` (`role="alert"`) — existing Goals-page tests reject unknown requests and then assert no alert (`progress.test.tsx`) or one status (`logging.test.tsx`), like F-08 v1.1. **The Reminders section comes after Logged entries** in the goal card, so the card's first list item stays the first entry (`e2e/cards.spec.ts`, `e2e/layout.spec.ts`). TEST-04's method type gains `delete` for the new DELETE route (list grows only). API, rules, AC and tests unchanged; §1.1, §4, §3 wording changed |

**Requirements:** FR-14 · **BR-12** (reminders are placeholders) · **BR-16** (reminder rules, new) · BR-05, BR-07 (privacy) · BR-14 (archived goals are read-only) · NFR-01, NFR-07, NFR-09 · role matrix (SDS §5.4)
**Acceptance criteria:** AC-58..AC-63 (plus the Sprint 3 journey TEST-E2E-S3)
**Depends on:** F-03 (goals), F-06 (goal status)
**Used by:** CC-05 (hardening: the four new routes join the protected-endpoint and error-shape checks)

---

## 1. Feature design

### 1.1 Behaviour and workflow
1. On each goal card on **Goals**, a **Reminders** section (v1.1: after Logged entries) lists the goal's reminders (time and weekdays) with a **Delete** button on each, and an add form: a time input (`HH:MM`), weekday checkboxes Mon..Sun and **Add reminder**.
2. At the top of **Goals** (v1.1: below the Summary card), a **Today's schedule** section lists today's reminders (weekday in Asia/Bangkok) of the participant's ACTIVE goals, sorted by time, for example "07:30 · Reading". Under it: "Reminders are shown in the app only — nothing is sent." (BR-12).
3. Reminders are visual cues only. The server has no job, timer, e-mail, SMS or push dependency (BR-12).

### 1.2 Rules
**BR-12 — reminders are placeholders:** a reminder is stored and displayed; nothing is ever sent to anyone and nothing is scheduled on the server.

**BR-16 — reminder rules (new):**
- `time` is `HH:MM`, 00:00–23:59.
- `days` is a non-empty list of `MON, TUE, WED, THU, FRI, SAT, SUN` without repeats; it is stored in that order whatever order was sent.
- At most **3** reminders per goal; at most one reminder per `time` per goal.
- Reminders can be added to ACTIVE and PAUSED goals, not to ARCHIVED goals. An archived goal's reminders cannot be deleted either (archived goals are read-only, F-06).
- A PAUSED goal keeps its reminders, but they are not in today's schedule.

### 1.3 Order of checks — `POST /api/goals/:id/reminders` (body `{ "time": "07:30", "days": ["MON","WED"] }`)
| # | Check | Response |
|---|---|---|
| 1 | Signed in | 401 `UNAUTHENTICATED` |
| 2 | Role is `PARTICIPANT` | 403 `FORBIDDEN` |
| 3 | `:id` is a database id, the goal exists and belongs to the caller | 404 `NOT_FOUND` "Goal not found." |
| 4 | Body: `time` matches `^([01]\d\|2[0-3]):[0-5]\d$`; `days` is a non-empty array of the 7 codes, no repeats | 422 `VALIDATION_ERROR` "Invalid reminder." with `details`: `time` "Must be a time from 00:00 to 23:59 (HH:MM)"; `days` "Choose one or more days: MON, TUE, WED, THU, FRI, SAT, SUN, each once" |
| 5 | Goal is not ARCHIVED | 409 `GOAL_ARCHIVED` |
| 6 | Goal has fewer than 3 reminders | 422 `REMINDER_LIMIT` "A goal can have at most 3 reminders." |
| 7 | No reminder with the same time on this goal | 409 `DUPLICATE_REMINDER` "This goal already has a reminder at that time." |
| — | Success | 201 `{ "reminder": { "id", "goalId", "time", "days", "createdAt" } }` |

Checks 6–7 and the insert run in **one transaction that locks the goal row** (`SELECT … FOR UPDATE`), so simultaneous requests cannot create a 4th reminder. The unique index `(goalId, time)` turns a race on the same time into the same 409 (Prisma `P2002`), never a 500.

### 1.4 Other routes
- `GET /api/goals/:id/reminders` → 200 `{ "reminders": [...] }` sorted by `time` (checks 1–3). Works for ACTIVE, PAUSED and ARCHIVED goals.
- `DELETE /api/goals/:id/reminders/:reminderId` → 204. Order of checks: 1–3 as above → `:reminderId` is a database id and the reminder belongs to this goal, else 404 `NOT_FOUND` "Reminder not found." → the goal is not ARCHIVED, else 409 `GOAL_ARCHIVED`. So when the goal is archived and the reminder id is unknown, the answer is 404 (404 before 409, SDS §5.3).
- `GET /api/reminders/today` (new router `/api/reminders`, `requireAuth` + `requireRole("PARTICIPANT")`) → 200 `{ "reminders": [ { "reminderId", "time", "goalId", "templateName" } ] }`: the caller's ACTIVE goals only, reminders whose `days` contain today's weekday in Asia/Bangkok, sorted by `time` then `goalId`.

### 1.5 Permissions
| Endpoint | Not signed in | Participant (owner) | Participant (not owner) | Program Manager |
|---|---|---|---|---|
| `POST /api/goals/:id/reminders` | 401 | 201 / 409 / 422 | 404 | 403 |
| `GET /api/goals/:id/reminders` | 401 | 200 | 404 | 403 |
| `DELETE /api/goals/:id/reminders/:reminderId` | 401 | 204 / 404 / 409 | 404 | 403 |
| `GET /api/reminders/today` | 401 | 200 (own goals only) | — | 403 |

### 1.6 Boundary cases
- Time: `00:00` and `23:59` accepted; `24:00`, `7:05`, `12:60`, `""` and `7.30` rejected.
- Days: `[]`, `["SUNDAY"]` and `["MON","MON"]` rejected; `["WED","MON"]` is stored as `["MON","WED"]`.
- Limit: the 3rd reminder → 201, the 4th → 422 `REMINDER_LIMIT`; the same time twice → 409 `DUPLICATE_REMINDER`.
- Weekday switch: clock 2026-11-15T16:59:59Z is Sunday 23:59:59 in Asia/Bangkok → today's schedule has the SUN reminders; 2026-11-15T17:00:00Z is Monday 00:00 → it has the MON reminders.
- Ids: `:id` or `:reminderId` 2147483648 → 404.

### 1.7 Out of scope
Sending anything (e-mail, SMS, push), server-side timers or cron jobs, editing a reminder (delete and add again), reminders with dates instead of weekdays, snooze, reminders for managers.

---

## 2. API specification

### `POST /api/goals/:id/reminders`
Request `{ "time": "07:30", "days": ["MON", "WED"] }`

| Status | Body |
|---|---|
| 201 | `{ "reminder": { "id": 5, "goalId": 7, "time": "07:30", "days": ["MON", "WED"], "createdAt": "…" } }` |
| 401 / 403 / 404 | `UNAUTHENTICATED` / `FORBIDDEN` / `NOT_FOUND` "Goal not found." |
| 409 | `GOAL_ARCHIVED`, `DUPLICATE_REMINDER` |
| 422 | `VALIDATION_ERROR` (details on `time` / `days`), `REMINDER_LIMIT` |

### `GET /api/goals/:id/reminders`
200 `{ "reminders": [ { "id", "goalId", "time", "days", "createdAt" } ] }` sorted by `time`; 401 / 403 / 404 as above.

### `DELETE /api/goals/:id/reminders/:reminderId`
204 with no body; 401 / 403 / 404 (`Goal not found.` or `Reminder not found.`); 409 `GOAL_ARCHIVED`.

### `GET /api/reminders/today`
200 `{ "reminders": [ { "reminderId": 5, "time": "07:30", "goalId": 7, "templateName": "Reading" } ] }`; 401 / 403.

---

## 3. Data & Schema
One additive migration, folder **`20261130000100_reminders`** (fixed name so it sorts after Sprint 2's `20261130000000_goal_events`; Prisma applies folders in name order). UTF-8 without a byte-order mark (Sprint 1 defect #25).
- Table `reminders`: `id` Int PK auto-increment; `goalId` Int → `goals(id)` ON DELETE CASCADE; `time` String (`HH:MM`); `days` String[] (canonical order); `createdAt` DateTime default now().
- Unique index `(goalId, time)`.
- `server/tests/harness.ts` adds `"reminders"` to its `TRUNCATE` list (no assertion changes). (v1.1) The TEST-04 list in `auth.test.ts` adds the four routes and its method type gains `"delete"`; no other line of an existing test changes.
- The previous image does not read the table, so rollback by image tag stays possible.

---

## 4. UI specification
| Element | Behaviour |
|---|---|
| Reminders section (goal card, after Logged entries — v1.1) | Lists the goal's reminders sorted by time, each as "07:30 · Mon, Wed" with **Delete**. Add form: time input, seven weekday checkboxes (Mon..Sun), **Add reminder**. |
| Add reminder | Disabled while saving (shared `Loading`) and while the time is empty or no day is ticked. Success: "Reminder added." and the list updates. 422 / 409: the server message in the card (`ErrorMessage`), inputs kept. |
| Delete | Removes the row on 204; errors shown in the card. |
| Archived goal | The list is shown without the add form and without Delete buttons. |
| Reminders list loading / failure (v1.1) | Quiet text "Loading reminders..." / "Reminders are not available right now." (no `role="status"` / `role="alert"`); the add form stays usable. |
| Today's schedule (v1.1) | A `<section>` region named by its heading **Today's schedule** (not a `.card`), below the Summary card: quiet "Loading today's schedule..." while fetching; rows "07:30 · Reading" in time order; text "Reminders are shown in the app only — nothing is sent."; empty: "No reminders today."; failure: quiet "Today's schedule is not available right now." (no `role="status"` / `role="alert"`). It is requested again after a reminder is added or deleted. |

---

## 5. Acceptance criteria
| AC | Requirement | Given / When / Then |
|---|---|---|
| **AC-58** | FR-14 | The owner adds a reminder to an ACTIVE or a PAUSED goal → 201; `GET` lists the goal's reminders sorted by time; the data is still there after a server restart or a page reload. |
| **AC-59** | BR-16 | An invalid time or days value (§1.6) → 422 `VALIDATION_ERROR` with the field in `details`; nothing is stored. |
| **AC-60** | BR-16 | A 4th reminder → 422 `REMINDER_LIMIT`; the same time again → 409 `DUPLICATE_REMINDER`; an archived goal → 409 `GOAL_ARCHIVED`; simultaneous adds never leave more than 3 reminders. |
| **AC-61** | FR-14 | The owner deletes a reminder → 204 and it is gone; an unknown id or a reminder of another goal → 404; an archived goal → 409. |
| **AC-62** | FR-14, BR-12, NFR-09 | Today's schedule lists only the reminders of ACTIVE goals for today's Asia/Bangkok weekday, sorted by time, and changes weekday at 17:00 UTC; the "nothing is sent" text is shown; the server has no sending or scheduling dependency. |
| **AC-63** | BR-05, BR-07, NFR-01 | All four routes: no session → 401; program manager → 403; another participant's goal → 404; an id above 2147483647 → 404; nothing changes. |

---

## 6. Software Test Specification
Server tests in `server/tests/reminders.test.ts` (participants A and B, manager, published template, clock mocked); client tests in `client/tests/reminders.test.tsx` (GoalsPage with mocked `fetch`); E2E in `e2e/reminders.spec.ts`.

| Test | AC | Level | Precondition / input | Action | Expected result |
|---|---|---|---|---|---|
| TEST-58 | AC-58 | API + DB | ACTIVE goal; PAUSED goal | Add 20:00, then 07:30 (days WED, MON) to the ACTIVE goal; add 09:00 to the PAUSED goal; GET both lists | 201 ×3; list 07:30 then 20:00, days in canonical order (`["MON","WED"]`); the paused goal lists 09:00 |
| TEST-59 | AC-59 | API + DB | ACTIVE goal | POST `24:00`, `7:05`, `12:60`, `""`, `7.30`; days `[]`, `["SUNDAY"]`, `["MON","MON"]`; then `00:00` and `23:59` | 422 `VALIDATION_ERROR` with field `time` / `days` and 0 rows stored; `00:00` and `23:59` → 201 |
| TEST-60 | AC-60 | API + DB / Integration | Goal with 2 reminders; archived goal; goal with 2 reminders for the race | 3rd then 4th; same time twice; POST on the archived goal; 5 rounds of 2 simultaneous adds with different times | 201 then 422 `REMINDER_LIMIT`; 409 `DUPLICATE_REMINDER`; 409 `GOAL_ARCHIVED`; each round ends with exactly 3 reminders (one 201, one 422) |
| TEST-61 | AC-61 | API + DB | Own reminder; the caller's other goal with a reminder; archived goal with a reminder | DELETE own; DELETE id 999999; DELETE the other goal's reminder through this goal's URL; DELETE on the archived goal | 204 and gone; 404; 404 and the other reminder remains; 409 and it remains |
| TEST-62 | AC-62 | API + DB | ACTIVE goal with SUN 08:00 and MON 07:00; PAUSED goal with SUN 06:00 | GET today at 2026-11-15T16:59:59Z, then at 17:00:00Z; read `server/package.json` | first: only 08:00; then: only 07:00; the package has none of `nodemailer`, `twilio`, `web-push`, `node-cron`, `firebase-admin` |
| TEST-63 | AC-63 | API | Goal G of A with a reminder | All four routes with no cookie; as manager; as B; with id 2147483648 | 401; 403; 404 "Goal not found."; 404; nothing changed |
| TEST-04 | AC-04, AC-63 | API | — | The four routes added to the protected-endpoint list in `auth.test.ts` | 401 without a session (no new test) |
| TEST-UI-15 | AC-58, AC-60, AC-61 (UI) | Component | Goal card; POST answers 201, then 409; DELETE answers 204 | Add 07:30 with Mon ticked; add the same time again; Delete | POST `/api/goals/7/reminders` body `{ time: "07:30", days: ["MON"] }`; "Reminder added."; the 409 message stays in the card; DELETE sent and the row removed |
| TEST-UI-16 | AC-62 (UI) | Component | Today's-schedule response with 2 reminders; then an empty one | Render Goals | rows "07:30 · Reading" and the second in time order; the "nothing is sent" text; then "No reminders today." |
| TEST-E2E-S3 | AC-58, AC-60, AC-62 | E2E (`e2e/reminders.spec.ts`) | Participant, published template and goal created by the test | Add 2 reminders for today's weekday; add the same time again; reload | the second add of the same time shows the 409 message; Today's schedule shows both reminders after the reload |

**Expected RED:** the routes do not exist (unknown route 404), there is no `reminders` table and no UI, so every new test fails on its assertions (all API tests are plain HTTP tests: no module is imported); existing tests are unchanged. Client: no Reminders section and no Today's schedule card.

---

## 7. Feature Definition of Done
- This contract is reviewed and merged before any F-09 test or code commit; then `test(red)` → `feat(db)` → `feat(F-09)` → `docs` commits, not squashed.
- RED runs on code identical to the base of the branch in `server/src`, `server/prisma`, `client/src`; it fails on assertions only; `tsc --noEmit` passes for server and client.
- All §6 tests and every earlier suite pass (server, client, E2E, both `tsc`, client build, `npm run test:restart`); no existing test changed, skipped or deleted (only the TEST-04 list and the harness `TRUNCATE` list grow).
- The migration is additive, has no BOM and has the fixed folder name; the previous image's server suite still passes against the new schema.
- Evidence in `docs/evidence/F-09/` (red/green runs with command, commit, time, pass/fail/skip counts); `docs/traceability.md` rows FR-14, BR-12, BR-16 and AC-58..AC-63 updated with the tested commit; feature status updated in `docs/features.md`; AI use recorded.
- Reviewer re-runs RED and GREEN, tries one rejected case (a 4th reminder) and one forbidden case (another participant's goal) against a local server, writes a specific review and merges.
