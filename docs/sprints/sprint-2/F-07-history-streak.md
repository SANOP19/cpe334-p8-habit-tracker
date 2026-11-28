# Feature Contract — F-07 History and Streak

| Version | Date | Author | Reviewer | Change |
|---|---|---|---|---|
| 1.0 | 2026-11-29 | Nitithorn Ketkaew | Nara Kosiyaporn | Contract written before implementation (D2-PR-1, Issue #109; implementation Issue #112, author Nara Kosiyaporn) |

**Requirements:** FR-11 (history of activity and goal changes) · FR-12 (streak) · **BR-11** (streak rule, final) · BR-10 · BR-14 · BR-13 (corrected values count) · BR-05, BR-07 · NFR-01, NFR-07, NFR-09
**Acceptance criteria:** AC-48..AC-52
**Depends on:** F-04 v1.2 (entries; per-entry correction history FR-16), F-05 (percent formula D-08), F-06 (goal events, `targetOn`, `statusOn`)
**Used by:** F-08 (same day rule)

---

## 1. Feature design

### 1.1 Behaviour and workflow
1. On **Goals**, each goal card (any status) has a **Goal history** button.
2. The client calls `GET /api/goals/:id/history` and shows: the streak ("Current streak: n days · Longest streak: m days"), the goal's changes (created, target changes, pauses, resumes, archive) and every logged day with its value, the target of that day, the percent and the Achieved badge.
3. Corrected days (`version > 0`) show the **Edited** badge; their correction history stays available from the entry row's **History** button (F-04 v1.2, FR-16) and is not repeated here.

### 1.2 BR-11 — streak rule (final)
- Calendar days in Asia/Bangkok (NFR-09). "Today" `T` = server date in Asia/Bangkok.
- Range: from the goal's start date (`goalStartDate`: the earliest of its first event date and its first entry date) to `asOf`:
  - `asOf = T` for ACTIVE and PAUSED goals;
  - `asOf` = the day before the archive date for ARCHIVED goals (days whose status is ARCHIVED never count).
- A day `D` is **achieved** when the goal has an entry dated `D` whose current value (after any correction) is ≥ the target of `D` (`targetOn`, BR-10).
- Days whose status is PAUSED (`statusOn`) are **skipped**: they neither count nor break the streak — also when an entry for that day was added after resuming.
- **Current streak:** walk back from `asOf` and count achieved days until the first non-skipped day that is not achieved. If `asOf = T` and `T` has no entry yet, the walk starts at `T − 1` (today is still open). If `T` has an entry below its target, the current streak is 0.
- **Longest streak:** the longest run of achieved days in the range with the same skip rule.
- Calculated by a pure function `calculateStreak(days, events, asOf, today)` in `server/src/lib/streak.ts`.

### 1.3 Order of checks — `GET /api/goals/:id/history`
| # | Check | Response |
|---|---|---|
| 1 | Signed in | 401 `UNAUTHENTICATED` |
| 2 | Role is `PARTICIPANT` | 403 `FORBIDDEN` |
| 3 | `:id` is a database id, the goal exists and belongs to the caller | 404 `NOT_FOUND` "Goal not found." |
| — | Success | 200 `{ history }` (§2) for ACTIVE, PAUSED and ARCHIVED goals |

### 1.4 Permissions
| Endpoint | Not signed in | Participant (owner) | Participant (not owner) | Program Manager |
|---|---|---|---|---|
| `GET /api/goals/:id/history` | 401 | 200 | 404 | 403 |

### 1.5 Boundary cases (target 20; goal created 2026-11-10; clock 2026-11-14 12:00 Asia/Bangkok unless stated)
| Case | Entries / events | current | longest |
|---|---|---|---|
| a. today still open | 11-10..11-13 achieved; no entry 11-14 | 4 | 4 |
| b. today missed | as a + 11-14 = 5 | 0 | 4 |
| c. gap | 11-10, 11-12, 11-13 achieved; no entry 11-11 | 2 | 2 |
| d. paused day skipped | 11-10, 11-12, 11-13 achieved; Pause on 11-11, Resume on 11-12 | 3 | 3 |
| e. later revision | 11-10..11-12 achieved; 11-13 = 25; target changed to 30 on 11-13 | 0 | 3 |
| f. archived | 11-10..11-12 achieved; Archive on 11-13 | 3 (`asOf` 11-12) | 3 |
| g. midnight | as a; clock 2026-11-14T16:59:59Z, then 2026-11-14T17:00:00Z | 4, then 0 (`asOf` 11-15, 11-14 not logged) | 4 |
| h. correction | as c, plus 11-11 = 5 (not achieved), then corrected to 20 | 2 → 4 | 2 → 4 |

---

## 2. API specification

### `GET /api/goals/:id/history`
| Status | Body |
|---|---|
| 200 | `{ "history": { "goalId": 7, "status": "ACTIVE", "dailyTarget": 30, "unit": "pages", "events": [ { "type": "TARGET_REVISED", "dailyTarget": 30, "effectiveDate": "2026-11-13", "createdAt": "…" }, { "type": "CREATED", "dailyTarget": 20, "effectiveDate": "2026-11-10", "createdAt": "…" } ], "days": [ { "entryId": 41, "entryDate": "2026-11-13", "value": 25, "note": null, "dailyTarget": 30, "percent": 83.3, "achieved": false, "version": 0 }, … ], "streak": { "current": 0, "longest": 3, "asOf": "2026-11-14" } } }` — `events` newest first (`effectiveDate`, then `id` descending); `days` = one item per entry, newest date first |
| 401 / 403 / 404 | `UNAUTHENTICATED` / `FORBIDDEN` / `NOT_FOUND` "Goal not found." |

`percent` and `achieved` follow D-08 (truncated, not capped) with the target of that day. A goal without events (F-06 AC-47) returns one synthetic `CREATED` event with the current target, dated by its Bangkok creation day.

---

## 3. Data & Schema
No schema change. Reads `goal_events` (F-06) and `activity_entries` (current values and `version`).

---

## 4. UI specification
| Element | Behaviour |
|---|---|
| Goal history button | On every goal card; toggles the panel; label "Goal history" (the per-entry **History** button of F-04 v1.2 is unchanged). |
| Loading / error | Shared `Loading` while fetching; on failure `ErrorMessage` with the server message inside the panel; the rest of the card keeps working. |
| Streak line | "Current streak: n days · Longest streak: m days" (1 day → "1 day"). |
| Goal changes | Newest first: "Created with a target of 20 pages — 2026-11-10", "Target changed to 30 pages — 2026-11-13", "Paused — …", "Resumed — …", "Archived — …". |
| Days | Newest first: date badge, value with unit, "target 30 pages", percent, Achieved badge when achieved, Edited badge when `version > 0`, note if any. |
| Empty | No entries: "No activity logged yet." (the goal changes and a 0-day streak are still shown). |

---

## 5. Acceptance criteria
| AC | Requirement | Given / When / Then |
|---|---|---|
| **AC-48** | FR-11 | Given a goal of the caller with entries and goal events, when they request its history, then the response is 200 with all events newest first and one day per entry newest first, each day with the target of its own date, percent, achieved and `version`; this works for ACTIVE, PAUSED and ARCHIVED goals. |
| **AC-49** | FR-12, BR-11 | The current and longest streak equal the values in §1.5 cases a, b and c (today open, today missed, gap). |
| **AC-50** | BR-11, BR-10, BR-14, BR-13 | Paused days are skipped (case d); a later target change does not change earlier days (case e); an archived goal stops the day before archiving (case f); a corrected value counts (case h). |
| **AC-51** | NFR-09 | `asOf` and "today" follow the Asia/Bangkok date across 17:00 UTC (case g). |
| **AC-52** | BR-05, BR-07, NFR-01 | No session → 401; program manager → 403; another participant's goal and id 2147483648 → 404; no data leaks. |

---

## 6. Software Test Specification
| Test | AC | Level | Precondition / input | Action | Expected result |
|---|---|---|---|---|---|
| TEST-49u-a | AC-49 | Unit (`server/tests/streak.test.ts`) | Case a | `calculateStreak` | 4 / 4 |
| TEST-49u-b | AC-49 | Unit | Case b | `calculateStreak` | 0 / 4 |
| TEST-49u-c | AC-49 | Unit | Case c | `calculateStreak` | 2 / 2 |
| TEST-49u-d | AC-50 | Unit | Case d | `calculateStreak` | 3 / 3 |
| TEST-49u-e | AC-50 | Unit | Cases e and f | `calculateStreak` | 0 / 3; 3 / 3 with `asOf` 11-12 |
| TEST-48 | AC-48 | API + DB (`server/tests/history.test.ts`) | Goal target 20 created 11-10; entries 11-12 = 15, 11-13 = 25; target changed to 30 on 11-13; Pause and Resume on 11-14 | GET history; archive the goal; GET again | events CREATED, TARGET_REVISED, PAUSED, RESUMED newest first; days 11-13 (30, 83.3, false) and 11-12 (20, 75, false); after Archive still 200 with ARCHIVED event and status |
| TEST-49 | AC-49 | API + DB | Cases a, b, c created through the API with the clock mocked | GET history | streak as §1.5 |
| TEST-50 | AC-50 | API + DB | Cases d, e, h through the API (correction with reason/version) | GET history | streak as §1.5; case h 2/2 before and 4/4 after the correction |
| TEST-51 | AC-51 | API + DB | Case a | GET history at 2026-11-14T16:59:59Z and at 17:00:00Z | `asOf` 2026-11-14 current 4; then `asOf` 2026-11-15 current 0 |
| TEST-52 | AC-52 | API | Goal of participant A | GET history with no cookie; as manager; as B; with id 2147483648 | 401; 403; 404; 404; bodies contain none of A's data |
| TEST-04 | AC-04, AC-52 | API | — | `GET /api/goals/1/history` added to the protected list | 401 (no new test) |
| TEST-UI-11 | AC-48 (UI) | Component (`client/tests/history.test.tsx`) | History response as in §2 | Click Goal history | streak line "Current streak: 0 days · Longest streak: 3 days"; "Target changed to 30 pages — 2026-11-13"; day row 11-13 with "target 30 pages", 83.3%, no Achieved badge |
| TEST-UI-12 | AC-48 (UI), NFR-07 | Component | History with no days; then a 500 answer | Click Goal history | "No activity logged yet." with the streak line; error message in the panel, card still usable |

**Expected RED:** no history route (unknown-route 404) and no `calculateStreak`; the unit test file cannot import the module, so the unit tests are written against `import("../src/lib/streak.js")` inside each test (fails at run time on the missing module, `tsc` still passes because `server/tsconfig.json` does not include `tests`) — the author confirms this before the RED commit; client: no Goal history button.

---

## 7. Feature Definition of Done
- Contract merged before the F-07 RED commit; commits `test(red)` → `feat(F-07)` → `docs`.
- RED fails on assertions (or the missing module at run time) only; both `tsc --noEmit` pass.
- All §6 tests and every earlier suite pass; no existing test changed, skipped or deleted.
- Evidence in `docs/evidence/F-07/`; traceability FR-11, FR-12, BR-11 and AC-48..AC-52 updated with the tested commit; feature status updated; AI use recorded.
- Reviewer checks cases a–h by hand against the API on a local server and one forbidden case.
