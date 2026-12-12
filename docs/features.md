# Feature Inventory
## Habit and Activity Tracking System — CPE 334 Theme 8

| Version | Date | Author | Reviewer | Change |
|---|---|---|---|---|
| 0.1 | 2026-11-14 | Nitithorn Ketkaew | Nara Kosiyaporn | First version (PR1, Issue #16) |
| 0.2 | 2026-11-29 | Nitithorn Ketkaew | Nara Kosiyaporn | Lab 7 approved change (CR #99): F-04 gains entry correction with revision history (FR-15, FR-16, BR-13) |
| 0.3 | 2026-11-29 | Nitithorn Ketkaew | Nara Kosiyaporn | Sprint 2 contracts (D2-PR-1, Issue #109): F-06..F-08 descriptions, requirements and dependencies made precise (BR-14, BR-15 added); **Status** column added (C3) |
| 0.4 | 2026-11-29 | Nara Kosiyaporn | Nitithorn Ketkaew | Sprint 3 contracts (D2-PR-2, Issue #110): F-09 description, requirements (BR-16 added), dependencies and status made precise; CC-05 points to its contract; coverage check BR-01..BR-16 |
| 0.5 | 2026-11-29 | Nitithorn Ketkaew | Nara Kosiyaporn | F-06 status → Tested (D2-PR-3, Issue #111) |
| 0.6 | 2026-11-29 | Nara Kosiyaporn | Nitithorn Ketkaew | F-07 status → Tested — `4af3358` (D2-PR-4, Issue #112) |
| 0.7 | 2026-11-29 | Nitithorn Ketkaew | Nara Kosiyaporn | F-08 status → Tested (D2-PR-5, Issue #113) |
| 0.8 | 2026-11-29 | Nitithorn Ketkaew | Nara Kosiyaporn | F-09 status → Tested (D2-PR-6, Issue #114) |
| 0.9 | 2026-12-06 | Nara Kosiyaporn | Nitithorn Ketkaew | Final baseline text (Issue #137): F-02 notes `minValue ≥ 0` (F-02 v1.2, #86); CC-05 points to `CC-05-hardening.md` v1.1 |
| 0.10 | 2026-12-12 | Nitithorn Ketkaew | Nara Kosiyaporn | Final results (Issue #135): F-06, F-07, F-08 Tested → Accepted `v0.4.0-sprint2`; final partner UAT and final regression noted for F-06..F-09; F-09 stays Tested until `v1.0.0`; CC-05 progress |
| 1.0 | 2026-12-12 | Nitithorn Ketkaew | Nara Kosiyaporn | Final status after the release `v1.0.0` (Issue #135): F-09 Tested → Accepted; CC-05 complete (AC-67); every feature Accepted |

Requirement IDs are defined in `docs/srs.md` §4. Acceptance criteria (AC) and planned tests for Sprint 1 are listed in `docs/project-brief.md` §9; from the Lab 7 change on, each feature contract (§5, §6) holds its AC and tests. All are mapped in `docs/traceability.md`.

**Status values:** *Planned* (contract or allocation only) · *In progress* (RED tests committed, implementation open) · *Implemented* (code merged into the sprint staging branch) · *Tested* (all its AC tests executed and passing at a recorded commit) · *Accepted* (released on `main` after review and, where applicable, partner UAT).

**Final version:** every feature and responsibility below is part of `v1.0.0` (`4832c51`); the full suites passed on it on 12 December 2026 (`docs/evidence/final/clean-clone-v1.0.0.txt`).

---

## 1. Product features

| ID | Feature | Description | Requirements | Depends on | Sprint | Status |
|---|---|---|---|---|---|---|
| **F-01** | Authentication and session | Seeded users sign in with email and password, see their identity, and sign out. Server-side sessions in the database; random token in an HttpOnly cookie; only its hash stored; fixed expiry. Provides the `requireAuth` / `requireRole` checks used by every later feature. | FR-01, FR-02, FR-03, NFR-01, NFR-02, NFR-03 | Server and client foundation (P1, P2) | 1 | Accepted — `v0.1.0-sprint1`; partner UAT accepted `v0.2.5-lab6` |
| **F-02** | Activity template management | A program manager creates a template (name, unit, `minValue ≥ 0`, `minValue < maxValue`) as a draft and publishes it. Participants see only published templates; managers see their own. | FR-04, FR-05, FR-06, BR-06 | F-01 | 1 | Accepted — `v0.1.0-sprint1`; partner UAT accepted `v0.2.5-lab6` |
| **F-03** | Goal setting | A participant creates a goal from a published template with a daily target that is positive and within the template range; at most one active goal per template. | FR-07, BR-08, BR-09 | F-01, F-02 | 1 | Accepted — `v0.1.0-sprint1`; partner UAT accepted `v0.2.5-lab6` |
| **F-04** | Daily activity logging | A participant records one entry per goal per calendar day; value within range; date not in the future and not more than 6 days back (Asia/Bangkok); simultaneous duplicates cannot both be stored. (v0.2, CR #99) The owner can correct an entry's value/note inside the same window, with a reason and the version they saw; every correction is kept as a revision they can read back; stale or simultaneous corrections cannot overwrite each other. | FR-08, FR-15, FR-16, BR-01, BR-02, BR-03, BR-04, BR-13, NFR-09, NFR-10 | F-03 | 1 (correction: Lab 7 change) | Accepted — `v0.1.0-sprint1`, partner UAT `v0.2.5-lab6`; correction released in `v0.3.0-lab7` / `v0.3.1-lab7` |
| **F-05** | Progress and privacy isolation | A participant sees entries and calculated progress (percent, achieved) for their own goals. Other participants' records return 404; program managers receive 403 on all goal data. | FR-09, BR-05, BR-07 | F-04 | 1 | Accepted — `v0.1.0-sprint1`; partner UAT accepted `v0.2.5-lab6` |
| **F-06** | Goal revision, pause and archive | A participant changes the target of an active or paused goal (applies from today), pauses, resumes or archives it; every change is a dated goal event, so past days keep their own target; only active goals accept entries and corrections. | FR-10, BR-10, BR-14, BR-15 | F-03, F-04, F-05 | 2 | Accepted — released in `v0.4.0-sprint2` (AC-40..AC-47 pass at `513ac44`, Issue #111); final partner UAT (UAT-11) accepted `v0.5.0-rc1` and `v1.0.0`; PASS in the final regression at `1f76755` |
| **F-07** | History and streak | Goal history (goal events and every logged day with the target of that day) and the current and longest streak; corrected days link to the entry correction history (FR-16). | FR-11, FR-12, BR-11 | F-04, F-06 | 2 | Accepted — released in `v0.4.0-sprint2` (AC-48..AC-52 pass at `4af3358`, Issue #112); final partner UAT (UAT-12) accepted `v0.5.0-rc1`; PASS in the final regression at `1f76755` |
| **F-08** | Progress summaries | Weekly (Monday–Sunday) and monthly summaries per own goal and overall: active, logged and achieved days, completion rate, total value. | FR-13 | F-05, F-06 (day rule of the F-07 contract) | 2 | Accepted — released in `v0.4.0-sprint2` (AC-53..AC-57 and TEST-E2E-S2 pass at `347348d`, Issue #113); final partner UAT (UAT-13) accepted `v0.5.0-rc1`; PASS in the final regression at `1f76755` |
| **F-09** | Reminder schedule placeholders | A participant adds and deletes reminders (time HH:MM and weekdays, at most 3 per goal, one per time) on own active or paused goals and sees today's reminders of active goals in the application; nothing is sent. | FR-14, BR-12, BR-16 | F-03, F-06 | 3 | Accepted — released in `v1.0.0` (AC-58..AC-63 and TEST-E2E-S3 pass at `4b96d8c`, contract v1.1, Issue #114); final partner UAT (UAT-14) accepted `v0.5.0-rc1`; PASS in the final regression at `1f76755`; live check PD-F-6 PASS on `v1.0.0` |

---

## 2. Cross-cutting system responsibilities

Some requirements are not owned by one feature. Each responsibility is established in one sprint and re-checked in every later sprint (regression).

| ID | Responsibility | Requirements | Established | Re-checked |
|---|---|---|---|---|
| **CC-01** | Safe, uniform error handling (one error shape, no stack traces or SQL, unexpected errors logged on the server) | NFR-05 | Sprint 1 — server foundation (P1, PR #12) | Every feature PR; Sprint 3 hardening |
| **CC-02** | Persistence and reproducible setup (migrations, seed, separate test database, data survives restart, README) | NFR-04, NFR-06 | Sprint 1 — P1 and release preparation (PR7) | Every release |
| **CC-03** | Configuration and secret handling (settings from environment, `.env.example` placeholders, no secrets in Git or client) | NFR-08 | Sprint 1 — P1, reviewed in every PR | Every PR review |
| **CC-04** | Shared UI states (loading, empty, error) | NFR-07 | Sprint 1 — client foundation (P2, PR #9) | Every feature with a screen |
| **CC-05** | Hardening, usability and regression (contract `docs/sprints/sprint-3/CC-05-hardening.md` v1.1, AC-64..AC-67) | All | Sprint 3 (AC-64, AC-65 at `0056b25`, #139; AC-66 at `0f80c29`, #141) | Final release: AC-67 complete on `v1.0.0` — final regression, restart check, two clean clones, live checks and partner re-test PASS (`docs/evidence/final/`) |

---

## 3. Coverage check

- Every FR (FR-01..FR-16) belongs to exactly one feature (FR-15, FR-16 added to F-04 by the Lab 7 change, CR #99).
- Every BR (BR-01..BR-16) belongs to a feature (BR-13 added to F-04 by CR #99; BR-14 and BR-15 added to F-06 by the Sprint 2 contracts; BR-12 and BR-16 belong to F-09, BR-16 added by the Sprint 3 contracts).
- Every NFR (NFR-01..NFR-10) belongs to a feature or a cross-cutting responsibility.
- F-06..F-08 have contracts with acceptance criteria AC-40..AC-57 and tests (v0.3); F-09 has its contract with acceptance criteria AC-58..AC-63 and CC-05 has AC-64..AC-67 (v0.4); the final status of every work item is listed in `docs/sprints/sprint-3/remaining-work.md`.
