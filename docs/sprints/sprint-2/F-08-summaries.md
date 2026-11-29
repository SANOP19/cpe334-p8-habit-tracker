# Feature Contract — F-08 Weekly and Monthly Progress Summaries

| Version | Date | Author | Reviewer | Change |
|---|---|---|---|---|
| 1.0 | 2026-11-29 | Nitithorn Ketkaew | Nara Kosiyaporn | Contract written before implementation (D2-PR-1, Issue #109; implementation Issue #113) |
| 1.1 | 2026-11-29 | Nitithorn Ketkaew | Nara Kosiyaporn | Before implementation (Issue #113): the summary is a **Summary card at the top of the Goals page**, not a new navigation item. Reason: the existing tests pin the participant navigation (`client/tests/layout.test.tsx`: Templates, Goals) and the header width at 375 px (`e2e/header.spec.ts` TEST-L6-79/94), so a third item would change existing tests, which §7 forbids. API, rules and AC unchanged; §1.1, §4, TEST-UI-13, TEST-UI-14 and TEST-E2E-S2 wording changed. Also §4 states: loading and failure are quiet muted text (no alert/status element), because the existing Goals page tests TEST-UI-07, TEST-UI-08 and TEST-L6-65 expect only their own alert/status elements (same choice as the F-05 progress note) |

**Requirements:** FR-13 · BR-10 (each day judged against its own target) · BR-11 (day rule shared with the streak) · BR-14 (paused/archived days) · BR-13 (corrected values count) · BR-05, BR-07 · NFR-01, NFR-07, NFR-09
**Acceptance criteria:** AC-53..AC-57 (plus the Sprint 2 journey TEST-E2E-S2)
**Depends on:** F-05 (percent formula D-08, `percentOf`), F-06 (`targetOn`, `statusOn`, `goalStartDate`); the day rule is the one written in the F-07 contract (§1.2), not F-07 code, so F-07 and F-08 can be built in parallel
**Used by:** —

---

## 1. Feature design

### 1.1 Behaviour and workflow
1. (v1.1) On **Goals**, a **Summary** card above the goal cards shows the summary (the Goals page is only for participants; no new navigation item).
2. The card shows the current week by default; the participant can switch to **Month** and move with **Previous** / **Next**.
3. The client calls `GET /api/summaries?period=week|month&date=YYYY-MM-DD`; the server returns, for each of the caller's goals that existed in that period, how many days counted, how many were logged and achieved, the completion rate and the total value, plus an overall line.

### 1.2 Period and day rules
- **Period:** `week` = Monday–Sunday (Asia/Bangkok calendar) containing `date`; `month` = the calendar month containing `date`. `date` defaults to today `T` (Asia/Bangkok).
- **Goals included:** every goal of the caller (any status) whose `goalStartDate` ≤ the period end, newest goal first (same order as `GET /api/goals`).
- **Days considered for a goal:** from max(period start, `goalStartDate`) to min(period end, `T`).
- **Active day:** a considered day whose status (`statusOn`) is ACTIVE; `T` counts only if it already has an entry (today is still open — same as the streak). PAUSED and ARCHIVED days are not active.
- **Achieved day:** an active day with an entry whose current value ≥ the target of that day (`targetOn`).
- Per goal: `activeDays`, `loggedDays` (considered days with an entry), `achievedDays`, `completionRate` = `percentOf(achievedDays, activeDays)` (truncated to one decimal, D-08; `null` when `activeDays` = 0), `totalValue` (sum of the current values of entries on considered days).
- **Overall:** sums of `activeDays` and `achievedDays` over the listed goals and `completionRate` from those sums (`null` when 0).
- A period entirely after `T` lists the goals that already started with zero counts and `null` rates.

### 1.3 Order of checks — `GET /api/summaries`
| # | Check | Response |
|---|---|---|
| 1 | Signed in | 401 `UNAUTHENTICATED` |
| 2 | Role is `PARTICIPANT` | 403 `FORBIDDEN` (program managers never see participant data — BR-07) |
| 3 | Query: `period` is `week` or `month`; `date` (if present) is a valid `YYYY-MM-DD` calendar date | 422 `VALIDATION_ERROR` "Choose a valid period." with `details` `period` "Must be week or month" / `date` "Must be a valid date in YYYY-MM-DD format" |
| — | Success | 200 `{ summary }`; only the caller's goals and entries are read (query scoped by `participantId`, BR-05) |

### 1.4 Permissions
| Endpoint | Not signed in | Participant | Program Manager |
|---|---|---|---|
| `GET /api/summaries` | 401 | 200 — own goals only | 403 |

### 1.5 Boundary cases
- Weeks: `2026-11-15` (Sunday) → 2026-11-09..2026-11-15; `2026-11-16` (Monday) → 2026-11-16..2026-11-22; `2026-11-30` (Monday) → 2026-11-30..2026-12-06 (crosses the month).
- Months: `2026-11-14` → 2026-11-01..2026-11-30; `2027-02-10` → 2027-02-01..2027-02-28; `2028-02-10` → 2028-02-01..2028-02-29.
- Rates: 2 of 3 → 66.6; 3 of 5 → 60; 0 active days → `null`.
- Invalid: `period=day`, missing `period`, `date=2026-02-30`, `date=14-11-2026` → 422.
- Worked example (clock 2026-11-14 12:00 Asia/Bangkok, Saturday):
  - Goal G (target 20, created 11-10): entries 11-10 = 20, 11-11 = 10, 11-13 = 25; paused on 11-12, resumed on 11-13; no entry on 11-14. Week of 11-14 (11-09..11-15): active days 11-10, 11-11, 11-13 → `activeDays` 3, `loggedDays` 3, `achievedDays` 2, `completionRate` 66.6, `totalValue` 55.
  - Goal H (target 5, created 11-10): entry 11-10 = 5; archived on 11-12 → `activeDays` 2 (11-10, 11-11), `loggedDays` 1, `achievedDays` 1, `completionRate` 50, `totalValue` 5.
  - Overall: `activeDays` 5, `achievedDays` 3, `completionRate` 60.
  - Week of 2026-11-08 (11-02..11-08): no goal started → `goals` `[]`, overall 0 / 0 / `null`. Week of 2026-11-30: G and H listed with zeros and `null`.

---

## 2. API specification

### `GET /api/summaries?period=week&date=2026-11-14`
| Status | Body |
|---|---|
| 200 | `{ "summary": { "period": "week", "start": "2026-11-09", "end": "2026-11-15", "goals": [ { "goalId": 8, "templateName": "Walking", "unit": "km", "status": "ARCHIVED", "activeDays": 2, "loggedDays": 1, "achievedDays": 1, "completionRate": 50, "totalValue": 5 }, { "goalId": 7, "templateName": "Reading", "unit": "pages", "status": "ACTIVE", "activeDays": 3, "loggedDays": 3, "achievedDays": 2, "completionRate": 66.6, "totalValue": 55 } ], "overall": { "activeDays": 5, "achievedDays": 3, "completionRate": 60 } } }` |
| 401 / 403 | `UNAUTHENTICATED` / `FORBIDDEN` |
| 422 | `VALIDATION_ERROR` (details on `period` / `date`) |

---

## 3. Data & Schema
No schema change. Reads goals, `goal_events` (F-06) and entries of the caller only.

---

## 4. UI specification
| Element | Behaviour |
|---|---|
| Placement (v1.1) | A **Summary** card at the top of the Goals page (participants only). The navigation stays Templates, Goals for participants and Templates for program managers. |
| Controls | **Week** / **Month** toggle (Week first); **Previous** and **Next** move by 7 days or one month; the label shows the period, e.g. "2026-11-09 – 2026-11-15" or "November 2026". |
| Table | One row per goal: activity name, status badge, "achieved X of Y days", completion % (or "—" when `null`), total with unit. Overall line below: "Overall: 3 of 5 active days achieved (60%)". |
| States (NFR-07) | (v1.1) While fetching: muted text "Loading summary..." (no `role="status"`); empty: `EmptyState` "No goals in this period."; failure: muted line "The summary is not available right now." (not an alert). Like the F-05 progress note, the card never adds an alert or status element, because the existing Goals page tests (TEST-UI-07, TEST-UI-08, TEST-L6-65) expect exactly the card's own alert/status elements. |

---

## 5. Acceptance criteria
| AC | Requirement | Given / When / Then |
|---|---|---|
| **AC-53** | FR-13 | Given goals and entries as in the worked example, when the owner requests the week of today, then the response is 200 with `start`, `end` and, per goal and overall, the counts, rates and totals of §1.5. |
| **AC-54** | FR-13, NFR-09 | Week and month bounds follow §1.5 (Monday start, a week crossing a month, 28/29/30-day months); a period after today lists started goals with zeros and `null`; a period before every goal is empty. |
| **AC-55** | BR-10, BR-11, BR-14, BR-13 | Each day is judged against its own target; paused days and archived days are not active days; today counts only once logged; corrected values count. |
| **AC-56** | FR-13 | An invalid or missing `period`, or an invalid `date`, → 422 `VALIDATION_ERROR` with the field in `details`. |
| **AC-57** | BR-05, BR-07, NFR-01 | Another participant's goals and entries never appear in or change the caller's summary; a program manager → 403; no session → 401. |

---

## 6. Software Test Specification
| Test | AC | Level | Precondition / input | Action | Expected result |
|---|---|---|---|---|---|
| TEST-54u-a | AC-54 | Unit (`server/tests/periods.test.ts`) | `periodBounds("week", d)` | d = 2026-11-15, 2026-11-16, 2026-11-30 | bounds as §1.5 |
| TEST-54u-b | AC-54 | Unit | `periodBounds("month", d)` | d = 2026-11-14, 2027-02-10, 2028-02-10 | bounds as §1.5 |
| TEST-53 | AC-53 | API + DB (`server/tests/summaries.test.ts`) | Worked example built through the API with the clock mocked | GET week of 2026-11-14 | body exactly as §2 (goal order, counts, 66.6, 50, 60, totals) |
| TEST-54a | AC-54 | API + DB | Worked example | GET `period=week` for 2026-11-08 and 2026-11-30 | `[]` with overall 0/0/`null`; G and H with zeros and `null` |
| TEST-54b | AC-54 | API + DB | Worked example | GET `period=month` for 2026-11-14 | `start` 2026-11-01, `end` 2026-11-30; same counts as the week |
| TEST-55 | AC-55 | API + DB | Goal target 20 created 11-12; entry 11-12 = 15; target changed to 10 on 11-13; entry 11-13 = 12; no entry 11-14 (today); then 11-12 corrected to 20 | GET week before and after the correction | before: achieved 1 of 2 (11-13 only); after: 2 of 2 |
| TEST-56 | AC-56 | API | — | `period=day`; no `period`; `date=2026-02-30`; `date=14-11-2026` | 422 `VALIDATION_ERROR` with `period` / `date` details |
| TEST-57 | AC-57 | API + DB | P1 as in the worked example; P2 has a goal on the same template with entries | P1 GET week; P2 GET week; manager GET; no cookie GET | P1's body equals TEST-53's; P2 sees only P2's goal; 403; 401 |
| TEST-04 | AC-04, AC-57 | API | — | `GET /api/summaries?period=week` added to the protected list | 401 (no new test) |
| TEST-UI-13 | AC-53 (UI) | Component (`client/tests/summary.test.tsx`) | Mocked summary response | Render the Summary card; click Month; click Previous | requests `period=week&date=<today>`, then `period=month…`, then the previous month; table shows "achieved 2 of 3 days", "66.6%", "55 pages" and the overall line |
| TEST-UI-14 | AC-53 (UI), NFR-07 | Component | Empty response; 500 response | Render the Summary card | "No goals in this period."; then "The summary is not available right now." and no alert element |
| TEST-E2E-S2 | AC-40, AC-42, AC-48, AC-53 | E2E (`e2e/sprint2.spec.ts`) | Participant and a published template created by the test | Set a goal, log today, change the target, pause and resume, open Goal history, read the Summary card, reload | "Target updated."; badge PAUSED then ACTIVE; history shows the target change and streak; Summary shows the goal; everything still shown after reload |

**Expected RED:** no summaries route (unknown route 404), no `periodBounds` (unit tests use a dynamic `import()` inside each test), no Summary card; existing tests unchanged.

---

## 7. Feature Definition of Done
- Contract merged before the F-08 RED commit; commits `test(red)` → `feat(F-08)` → `docs`; the PR is merged after F-07's.
- RED fails on assertions (or the missing module at run time) only; both `tsc --noEmit` pass.
- All §6 tests and every earlier suite pass (server, client, E2E incl. TEST-E2E-S2, build, `npm run test:restart`); no existing test changed.
- Evidence in `docs/evidence/F-08/`; traceability FR-13 and AC-53..AC-57 updated with the tested commit; feature status updated; README feature list mentions goal changes, history, streak and summaries; AI use recorded.
- Reviewer checks the worked example by hand on a local server, tries `period=day` and a manager request.
