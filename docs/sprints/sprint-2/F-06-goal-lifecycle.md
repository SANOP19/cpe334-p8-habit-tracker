# Feature Contract — F-06 Goal Revision, Pause and Archive

| Version | Date | Author | Reviewer | Change |
|---|---|---|---|---|
| 1.0 | 2026-11-29 | Nitithorn Ketkaew | Nara Kosiyaporn | Contract written before implementation (D2-PR-1, Issue #109; implementation Issue #111) |
| 1.1 | 2026-11-29 | Nitithorn Ketkaew | Nara Kosiyaporn | Before implementation (Issue #111): `GET /api/goals/:id/progress` keeps its response shape — `days` items do **not** gain a `dailyTarget` field; `percent` and `achieved` still use the target of each day's own date. Reason: the existing tests TEST-24a, TEST-24b and TEST-L6-87 compare `days` and the progress body exactly, so a new field would have changed existing tests, which §7 forbids. The target of each day is shown by F-07 history (`GET /api/goals/:id/history`). §2 and the header changed; AC and tests unchanged |

**Requirements:** FR-10 · BR-10 (historical invariance) · **BR-14** (goal status changes, new) · **BR-15** (only ACTIVE goals accept entries or corrections, new) · BR-08 (target in range) · BR-09 (one active goal per template) · BR-05, BR-07 (privacy) · BR-13 (interaction with entry corrections) · NFR-01, NFR-04, NFR-05, NFR-09, NFR-10 · role matrix (SDS §5.4)
**Acceptance criteria:** AC-40..AC-47
**Depends on:** F-03 (goals), F-04 v1.2 (entries and corrections), F-05 (progress)
**Used by:** F-07 (goal events, day targets, day status), F-08 (same), F-09 (archived goals take no reminders)
**Changes to earlier contracts:** F-03 v1.1 (creating a goal also stores its first event), F-04 v1.3 (BR-15 check on POST and PATCH of entries), F-05 v1.3 / v1.4 (each progress day uses the target of its own date; the response shape is unchanged)

---

## 1. Feature design

### 1.1 Behaviour and workflow
1. On **Goals**, each goal card shows the goal's status badge (`ACTIVE`, `PAUSED`, `ARCHIVED`) and, for goals that are not archived, **Change target**, **Pause** (ACTIVE) or **Resume** (PAUSED) and **Archive**.
2. **Change target:** the participant enters a new daily target; the client sends `PATCH /api/goals/:id` with `{ dailyTarget }`. The new target applies from today (Asia/Bangkok) onwards; every entry dated before today keeps the target that applied on its own date, so its percent and achieved flag do not change (BR-10).
3. **Pause / Resume / Archive:** the client sends `PATCH /api/goals/:id/status` with `{ status }`. A paused goal can be resumed; an archived goal is final and read-only.
4. Only an ACTIVE goal accepts new entries and entry corrections (BR-15). Entries, corrections, progress and history of paused and archived goals stay readable.
5. Every creation, target change and status change is stored as a **goal event** (§3); F-07 shows them as the goal's history and F-07/F-08 use them to know the target and the status of each day.

### 1.2 Rules
**BR-10 — historical invariance:** the target that applies to a calendar day `D` is the target of the latest goal event with `effectiveDate ≤ D` (ties: the event stored last). A revision made on day `T` has `effectiveDate = T`, so it changes the target of `T` and later days only. If several revisions are made on the same day, the last one is the target of that day; all are kept. A day before the goal's first event (an entry back-dated before the goal was created) uses the first event's target.

**BR-14 — goal status changes:**

| From \ To | ACTIVE | PAUSED | ARCHIVED |
|---|---|---|---|
| ACTIVE | 409 `INVALID_STATUS_CHANGE` | allowed (event `PAUSED`) | allowed (event `ARCHIVED`) |
| PAUSED | allowed (event `RESUMED`) — if no other ACTIVE goal for the template, else 409 `DUPLICATE_ACTIVE_GOAL` | 409 `INVALID_STATUS_CHANGE` | allowed (event `ARCHIVED`) |
| ARCHIVED | 409 `GOAL_ARCHIVED` | 409 `GOAL_ARCHIVED` | 409 `GOAL_ARCHIVED` |

The target of an ACTIVE or PAUSED goal can be changed; an ARCHIVED goal's target cannot (409 `GOAL_ARCHIVED`). Pausing frees the template for BR-09, so a new goal for the same template may be created while the old one is paused; resuming the old one is then refused.

**BR-15 — writes only on ACTIVE goals:** `POST /api/goals/:id/entries` and `PATCH /api/goals/:id/entries/:entryId` on a PAUSED or ARCHIVED goal → 409 `GOAL_NOT_ACTIVE` "This goal is paused or archived. Resume it to record or correct activity." Nothing is stored. (This decides the question left open by the Lab 7 impact analysis, debt TD-3.)

**Status of a day** (used by F-07/F-08): the status after the last goal event with `effectiveDate ≤ D` (`CREATED`, `RESUMED` → ACTIVE; `PAUSED` → PAUSED; `ARCHIVED` → ARCHIVED; `TARGET_REVISED` keeps the previous status); before the first event → ACTIVE.

### 1.3 Order of checks — `PATCH /api/goals/:id` (change target)
| # | Check | Response |
|---|---|---|
| 1 | Signed in | 401 `UNAUTHENTICATED` |
| 2 | Role is `PARTICIPANT` | 403 `FORBIDDEN` |
| 3 | `:id` is a database id, the goal exists and belongs to the caller | 404 `NOT_FOUND` "Goal not found." |
| 4 | Body: `dailyTarget` is a finite JSON number | 422 `VALIDATION_ERROR` "Enter a daily target." with `details` `dailyTarget` "Must be a number" |
| 5 | Goal is not ARCHIVED | 409 `GOAL_ARCHIVED` "An archived goal cannot be changed." |
| 6 | BR-08: `dailyTarget > 0` and inside the template's `[minValue, maxValue]` | 422 `TARGET_OUT_OF_RANGE` (same message as F-03) |
| — | Same value as the current target | 200 `{ goal }`; no event stored |
| — | Success | one transaction: `goals.dailyTarget` = new value; event `TARGET_REVISED` (`dailyTarget` = new value, `effectiveDate` = today Asia/Bangkok) → 200 `{ goal }` |

Other body fields (e.g. `status`, `templateId`, `participantId`) are ignored.

### 1.4 Order of checks — `PATCH /api/goals/:id/status`
| # | Check | Response |
|---|---|---|
| 1–3 | As §1.3 | 401 / 403 / 404 |
| 4 | Body: `status` is one of `ACTIVE`, `PAUSED`, `ARCHIVED` | 422 `VALIDATION_ERROR` "Choose a valid status." with `details` `status` "Must be ACTIVE, PAUSED or ARCHIVED" |
| 5 | Goal is not ARCHIVED | 409 `GOAL_ARCHIVED` |
| 6 | New status differs from the current one | 409 `INVALID_STATUS_CHANGE` "The goal is already <status>." |
| 7 | To `ACTIVE`: no other ACTIVE goal of the caller for the same template | 409 `DUPLICATE_ACTIVE_GOAL` "You already have an active goal for this activity." (service check; the BR-09 partial unique index turns a simultaneous race into the same 409, never a 500) |
| — | Success | one transaction: `goals.status` = new status; event `PAUSED` / `RESUMED` / `ARCHIVED` (`dailyTarget` = current target, `effectiveDate` = today) → 200 `{ goal }` |

### 1.5 Entry writes (BR-15)
- `POST /api/goals/:id/entries` (F-04 §1.3): new check **4b** after the body check (4) and before the date rules (5): goal status is ACTIVE, else 409 `GOAL_NOT_ACTIVE`.
- `PATCH /api/goals/:id/entries/:entryId` (F-04 §1.7): new check **5b** after the body check (5) and before `ENTRY_LOCKED` (6): goal status is ACTIVE, else 409 `GOAL_NOT_ACTIVE`; the entry, its `version` and its revisions are unchanged.
- The check comes after body validation so a malformed request always gets the same 422 (SDS §5.3 order: request first, then state and rules).

### 1.6 Permissions
| Endpoint | Not signed in | Participant (owner) | Participant (not owner) | Program Manager |
|---|---|---|---|---|
| `PATCH /api/goals/:id` | 401 | 200 / 409 / 422 | 404 | 403 |
| `PATCH /api/goals/:id/status` | 401 | 200 / 409 / 422 | 404 | 403 |

### 1.7 Boundary cases (template 10–50 pages; clock 2026-11-14 12:00 Asia/Bangkok unless stated)
- Target: 10 and 50 accepted; 0, 9.99, 50.01 and −1 → `TARGET_OUT_OF_RANGE`; `"20"`, `null`, missing → `VALIDATION_ERROR`.
- Invariance: goal target 20, entries 2026-11-12 = 15 and 2026-11-14 = 15; change target to 15 on 2026-11-14 → 2026-11-12 stays 75 % not achieved; 2026-11-14 becomes 100 % achieved; `achievedCount` 0 → 1.
- Same day twice: change to 15 then to 30 on 2026-11-14 → two events; the 14 Nov entry is judged against 30.
- Midnight: a change made at 2026-11-14T16:59:59Z is dated 2026-11-14; one made at 2026-11-14T17:00:00Z is dated 2026-11-15.
- Pause/resume on the same day: status of that day = the status after the last event (ACTIVE after Pause → Resume).
- Ids: `:id` 2147483648 → 404.

### 1.8 Out of scope
Deleting goals; un-archiving; changing a goal's template; editing or deleting goal events; scheduled (future-dated) revisions; managers seeing goal history.

---

## 2. API specification

### `PATCH /api/goals/:id`
Request `{ "dailyTarget": 15 }`

| Status | Body |
|---|---|
| 200 | `{ "goal": { "id", "templateId", "dailyTarget": 15, "status", "createdAt", "template": { "id", "name", "unit", "minValue", "maxValue" } } }` (same shape as F-03) |
| 401 / 403 / 404 | `UNAUTHENTICATED` / `FORBIDDEN` / `NOT_FOUND` "Goal not found." |
| 409 | `GOAL_ARCHIVED` |
| 422 | `VALIDATION_ERROR` (details), `TARGET_OUT_OF_RANGE` |

### `PATCH /api/goals/:id/status`
Request `{ "status": "PAUSED" }`

| Status | Body |
|---|---|
| 200 | `{ "goal": { …, "status": "PAUSED" } }` |
| 401 / 403 / 404 | as above |
| 409 | `GOAL_ARCHIVED`, `INVALID_STATUS_CHANGE`, `DUPLICATE_ACTIVE_GOAL` |
| 422 | `VALIDATION_ERROR` (details) |

### Changed: `POST /api/goals/:id/entries`, `PATCH /api/goals/:id/entries/:entryId`
Additional answer 409 `{ "error": { "code": "GOAL_NOT_ACTIVE", "message": "This goal is paused or archived. Resume it to record or correct activity." } }`.

### Changed: `GET /api/goals/:id/progress` (F-05 v1.3, v1.4)
`percent` and `achieved` of each `days` item use the target of that day's own date (BR-10). The response shape is unchanged (v1.1): no new field; the top-level `dailyTarget` is the current target. The target of each day is returned by F-07 history.

---

## 3. Data & Schema
One additive migration, folder **`20261130000000_goal_events`** (fixed name so it sorts after Lab 7's `20261129000000_entry_correction`; Prisma applies folders in name order). UTF-8 without a byte-order mark (Sprint 1 defect #25).
- Enum `GoalEventType` = `CREATED`, `TARGET_REVISED`, `PAUSED`, `RESUMED`, `ARCHIVED`.
- Table `goal_events`: `id` Int PK auto-increment; `goalId` Int → `goals(id)` ON DELETE CASCADE; `type` GoalEventType; `dailyTarget` Float (the target in force after the event); `effectiveDate` String `YYYY-MM-DD` (Asia/Bangkok); `createdAt` DateTime default now(); index `(goalId, effectiveDate)`.
- Backfill in the same migration — one `CREATED` event per existing goal, dated by the goal's creation day in Asia/Bangkok:
  `INSERT INTO "goal_events" ("goalId","type","dailyTarget","effectiveDate","createdAt") SELECT "id",'CREATED',"dailyTarget",to_char(("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok','YYYY-MM-DD'),"createdAt" FROM "goals";`
- `goals.dailyTarget` and `goals.status` keep holding the **current** values, so Sprint 1 code and the previous image keep working (rollback by image tag stays possible). A goal without events (created by the previous image after a rollback) is treated as having its current target and status since creation.
- `POST /api/goals` (F-03 v1.1) stores the goal and its `CREATED` event in one transaction.
- Test harness: `server/tests/harness.ts` adds `"goal_events"` to its `TRUNCATE` list (no assertion changes).

Pure helpers in `server/src/lib/goal-timeline.ts`: `targetOn(events, date, fallbackTarget)`, `statusOn(events, date, fallbackStatus)`, `goalStartDate(events, entries)` (earliest event date or entry date) — used by F-05, F-07 and F-08.

---

## 4. UI specification
| Element | Behaviour |
|---|---|
| Goal card header | Template name and status badge (unchanged). Archived goals are listed after active and paused ones under the heading "Archived goals". |
| Change target (ACTIVE, PAUSED) | Button **Change target** opens an inline form: number input "New daily target (unit)" (`step="any"`, placeholder `min - max`), **Save target**, **Cancel**. Save disabled while saving (shared `Loading`) and when the value is empty or equal to the current target. Success: "Target updated."; the card shows the new target; progress is requested again. 409/422: the server message in the card (`ErrorMessage`), value kept. |
| Pause / Resume | **Pause** on ACTIVE goals, **Resume** on PAUSED goals. Success: badge changes; the Log activity form and Edit buttons appear or disappear. Errors (e.g. `DUPLICATE_ACTIVE_GOAL` on Resume) shown in the card. |
| Archive | **Archive** on ACTIVE and PAUSED goals asks "Archive this goal? It cannot be resumed." (browser confirm); Cancel sends nothing. |
| Paused goal | No Log activity form and no Edit buttons; text "This goal is paused. Resume it to record activity." Entries, corrections history and progress still shown. |
| Archived goal | No Log form, no Edit, no Change target / Pause / Resume / Archive; text "This goal is archived." |

---

## 5. Acceptance criteria
| AC | Requirement | Given / When / Then |
|---|---|---|
| **AC-40** | FR-10, BR-10 | Given an ACTIVE goal (target 20) with entries dated before today and today, when its owner changes the target to 15, then the response is 200 with target 15, one `TARGET_REVISED` event dated today is stored, the progress of every entry dated before today is unchanged, and today's entry is judged against 15. Two changes on one day: the last counts. |
| **AC-41** | BR-08 | A new target ≤ 0, below `minValue` or above `maxValue` → 422 `TARGET_OUT_OF_RANGE`; a non-number → 422 `VALIDATION_ERROR`; nothing changes and no event is stored. `minValue` and `maxValue` are accepted. The same value as the current target → 200 and no new event. |
| **AC-42** | BR-14 | ACTIVE→PAUSED, PAUSED→ACTIVE, ACTIVE→ARCHIVED and PAUSED→ARCHIVED → 200 with the new status and the matching event; same status → 409 `INVALID_STATUS_CHANGE`; any status or target change of an ARCHIVED goal → 409 `GOAL_ARCHIVED`; an unknown status → 422 `VALIDATION_ERROR`; nothing changes on a rejection. |
| **AC-43** | BR-09, BR-14 | While goal G1 is PAUSED, its owner can create a new goal G2 for the same template (201); resuming G1 then → 409 `DUPLICATE_ACTIVE_GOAL`. Two simultaneous resumes of two paused goals of the same template → exactly one 200 and one 409, and exactly one ACTIVE goal remains. |
| **AC-44** | BR-15 | POST entry on a PAUSED or an ARCHIVED goal → 409 `GOAL_NOT_ACTIVE` and no row is stored; GET entries and GET progress of those goals → 200. After Resume, POST works again (201). |
| **AC-45** | BR-15, BR-13, BR-10 | A correction (`PATCH …/entries/:entryId`) on a PAUSED or ARCHIVED goal → 409 `GOAL_NOT_ACTIVE`; the entry, its `version` and its revisions are unchanged. On an ACTIVE goal, correcting an entry dated before a target change recomputes that day with the target of its own date. |
| **AC-46** | BR-05, BR-07, NFR-01 | For both new routes: no session → 401; program manager → 403; another participant's goal → 404; id 2147483648 → 404; nothing changes. |
| **AC-47** | NFR-04, BR-10 | A goal without events behaves as if its current target and status applied since creation (progress unchanged). The migration's backfill gives each existing goal exactly one `CREATED` event with its current target, dated by its creation day in Asia/Bangkok. |

---

## 6. Software Test Specification
Server tests in `server/tests/goal-lifecycle.test.ts` (participants A and B, manager, published templates 10–50 and 0–30, clock mocked) unless stated; client tests in `client/tests/goal-lifecycle.test.tsx` (GoalsPage with mocked `fetch`).

| Test | AC | Level | Precondition / input | Action | Expected result |
|---|---|---|---|---|---|
| TEST-40u-a | AC-40 | Unit | `targetOn` with events CREATED 20 (11-10), TARGET_REVISED 15 (11-14), TARGET_REVISED 30 (11-14) | Ask for 11-09, 11-12, 11-14, 11-20 | 20 (before first event), 20, 30 (last of the day), 30 |
| TEST-40u-b | AC-42 | Unit | `statusOn` with CREATED (11-10), PAUSED (11-12), RESUMED (11-12), PAUSED (11-13), ARCHIVED (11-14) | Ask for 11-09..11-15 | ACTIVE, ACTIVE, ACTIVE, ACTIVE, PAUSED, ARCHIVED, ARCHIVED |
| TEST-40u-c | AC-47 | Unit | No events; fallback target 20, status ACTIVE | `targetOn`, `statusOn`, `goalStartDate` | 20; ACTIVE; earliest entry date |
| TEST-40 | AC-40 | API + DB | Goal target 20; entries 11-12 = 15, 11-14 = 15 | PATCH target 15; GET progress; PATCH 30; GET progress | 200 target 15, one event dated 2026-11-14; 11-12 75 % false, 11-14 100 % true, `achievedCount` 1; after 30: 11-14 50 % false; 11-12 unchanged |
| TEST-41a | AC-41 | API + DB | Goal target 20 (template 10–50) | PATCH 0, 9.99, 50.01, −1, `"20"`, `null`, `{}`; then 10 and 50 | `TARGET_OUT_OF_RANGE` / `VALIDATION_ERROR` (field `dailyTarget`); target and events unchanged after each; 10 and 50 → 200 |
| TEST-41b | AC-41 | API + DB | Goal target 20 | PATCH 20 | 200, target 20, event count unchanged |
| TEST-42a | AC-42 | API + DB | ACTIVE goal | PAUSED → ACTIVE → ARCHIVED; second goal ACTIVE → PAUSED → ARCHIVED | each 200 with the new status; events PAUSED, RESUMED, ARCHIVED in order with the current target and today's date |
| TEST-42b | AC-42 | API + DB | ACTIVE goal, PAUSED goal, ARCHIVED goal | ACTIVE→ACTIVE; PAUSED→PAUSED; ARCHIVED→ACTIVE / PAUSED / ARCHIVED; target change on ARCHIVED; status `"DONE"` and missing | 409 `INVALID_STATUS_CHANGE` ×2; 409 `GOAL_ARCHIVED` ×4; 422 `VALIDATION_ERROR` ×2; statuses, targets and events unchanged |
| TEST-43 | AC-43 | API + DB / Integration | A: goal G1 on template T | Pause G1; POST goal G2 on T; resume G1. Then: two paused goals of T, two simultaneous resumes (5 rounds) | G2 201; resume 409 `DUPLICATE_ACTIVE_GOAL`; each round exactly one 200 and one 409 and exactly one ACTIVE goal on T |
| TEST-44 | AC-44 | API + DB | Paused goal and archived goal | POST valid entry on each; GET entries and progress; resume the paused goal and POST again | 409 `GOAL_NOT_ACTIVE` ×2 and 0 new rows; GETs 200; after resume 201 |
| TEST-45a | AC-45 | API + DB | Entry (version 0) on a goal; goal paused; another goal archived with an entry | PATCH each entry with a valid correction | 409 `GOAL_NOT_ACTIVE`; value, note, `version` 0 and revisions `[]` unchanged |
| TEST-45b | AC-45 | API + DB | Target 20; entry 11-12 = 15; target changed to 10 on 11-14 | PATCH the 11-12 entry to 19 (reason, version 0); GET progress | 200; 11-12 = 95 % not achieved (judged against 20, not 10) |
| TEST-46 | AC-46 | API | Goal G of A | Both routes with no cookie; as manager; as B; with id 2147483648 | 401; 403; 404 "Goal not found." (B and big id); G unchanged |
| TEST-47a | AC-47 | API + DB | Goal created directly with Prisma without events (target 20), entries 11-12 = 15, 11-13 = 25 | GET progress; PATCH target 30 | progress as Sprint 1 (75 % false, 125 % true); after the change 11-12/11-13 unchanged |
| TEST-47b | AC-47 | Integration | Goal created at 2026-11-14T17:30:00Z (target 12) with no events | Run the backfill `INSERT` read from the migration file | exactly one event: `CREATED`, target 12, `effectiveDate` 2026-11-15 |
| TEST-04 | AC-04, AC-46 | API | — | Both new routes added to the protected-endpoint list in `auth.test.ts` | 401 without a session (no new test) |
| TEST-UI-09 | AC-40, AC-41 (UI) | Component | ACTIVE goal target 20; PATCH answers 200 then 422 | Change target → 15 → Save target; then 60 → Save | PATCH `/api/goals/7` body `{ dailyTarget: 15 }`; "Target updated."; progress requested again; 422 message in the card, value kept; Save disabled for an empty or unchanged value |
| TEST-UI-10 | AC-42, AC-44 (UI) | Component | ACTIVE goal; PATCH status answers with PAUSED, then ACTIVE | Pause; Resume; Archive with confirm false, then true | PATCH `/api/goals/7/status` `{ status: "PAUSED" }`; Log form and Edit hidden with the paused text; Resume shows them again; confirm false sends nothing; true sends `ARCHIVED` and shows "This goal is archived." |

**Expected RED:** the routes do not exist (unknown route 404), POST/PATCH entries accept paused goals (no paused goals can be made through the API, so tests set status with Prisma where needed), progress has no per-day target, no `goal_events` table for TEST-47b — every new test fails on its assertions; existing tests are unchanged. The unit tests load `server/src/lib/goal-timeline.ts` with a dynamic `import()` inside each test, so before the module exists each test fails at run time while the other tests still run (`server/tsconfig.json` does not compile `tests`). Client: no Change target / Pause / Resume / Archive buttons.

---

## 7. Feature Definition of Done
- This contract is reviewed and merged before any F-06 test or code commit; then `test(red)` → `feat(db)` → `feat(F-06)` → `docs` commits, not squashed.
- RED runs on code identical to the base of the branch in `server/src`, `server/prisma`, `client/src`; it fails on assertions only; `tsc --noEmit` passes for server and client.
- All §6 tests and every earlier suite pass (server, client, E2E, both `tsc`, client build, `npm run test:restart`); no existing test changed, skipped or deleted (only the TEST-04 list and the harness `TRUNCATE` list grow).
- The migration is additive, has no BOM and has the fixed folder name; the previous image's server suite still passes against the new schema.
- Evidence in `docs/evidence/F-06/` (red/green runs with command, commit, time, pass/fail/skip counts); `docs/traceability.md` rows FR-10, BR-10, BR-14, BR-15 and AC-40..AC-47 updated with the tested commit; feature status updated in `docs/features.md`; AI use recorded.
- Reviewer re-runs RED and GREEN, tries one rejected case (e.g. POST entry on a paused goal) and one forbidden case (another participant's goal) against a local server, writes a specific review and merges.
