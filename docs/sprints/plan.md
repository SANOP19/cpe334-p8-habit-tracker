# Three-Sprint Plan
## Habit and Activity Tracking System — CPE 334 Theme 8

| Version | Date | Author | Reviewer | Change |
|---|---|---|---|---|
| 0.1 | 2026-11-14 | Nitithorn Ketkaew | Nara Kosiyaporn | First version (PR1, Issue #16) |
| 0.2 | 2026-11-29 | Nitithorn Ketkaew | Nara Kosiyaporn | Sprint 2 as planned in the Sprint 2 contracts (D2-PR-1, Issue #109): requirements, dependencies, data changes, integration branch, delivery PRs and releases; F-06 author changed (reason below) |
| 0.3 | 2026-11-29 | Nara Kosiyaporn | Nitithorn Ketkaew | Sprint 3 as planned in the Sprint 3 contracts (D2-PR-2, Issue #110): contracts, delivery PRs, release candidate and the remaining-work list |
| 0.4 | 2026-12-03 | Nitithorn Ketkaew | Nara Kosiyaporn | Final Delivery PRs and the final release (Issue #131); Q-03 closed without asking |

Features are defined in `docs/features.md`; requirement coverage is in `docs/traceability.md`. Together the three sprints cover every baseline FR, BR and NFR.

---

## Sprint 1 — Small working domain slice
**Goal:** a participant can sign in, choose a published template, set a goal, record daily activity and see calculated progress; a program manager can create and publish templates; the server enforces authentication, roles, record ownership and the logging rules, and data persists in PostgreSQL.

| Item | Detail |
|---|---|
| Features | F-01 Authentication and session · F-02 Template management · F-03 Goal setting · F-04 Daily logging · F-05 Progress and privacy |
| Cross-cutting established | CC-01 error handling · CC-02 persistence and setup · CC-03 configuration and secrets · CC-04 UI states |
| Dependencies | Server and client foundation (P1, P2, merged) → F-01 → F-02 → F-03 → F-04 → F-05 → release preparation |
| Completion outcome | Reviewed release on `main`, tag `v0.1.0-sprint1`; AC-01..AC-33 executed with recorded results; README setup verified on a clean clone |
| Checkpoint | Deliverable 1 |

**Why this scope is feasible:** the slice has five tables and twelve endpoints and reuses the stack both members used in Labs 1–4 (React, Express, PostgreSQL with Prisma, Vitest, Playwright). The foundations (server, database constraints, test harness, client shell) are already merged, so each feature PR adds one bounded behaviour on top. It still meets the course minimum: real authentication with two roles, a domain transaction (recording an entry) with business-rule rejection (range, date, duplicate), and access restrictions tested on the backend.

**Delivery order (8 PRs):**

| PR | Content | Author | Reviewer |
|---|---|---|---|
| PR1 | Remaining baseline documents (this plan, features, traceability, DoD) | Nitithorn | Nara |
| PR2 | F-01 | Nitithorn | Nara |
| PR3 | F-02 | Nara | Nitithorn |
| PR4 | F-03 | Nitithorn | Nara |
| PR5 | F-04 (main TDD evidence) | Nara | Nitithorn |
| PR6 | F-05 | Nitithorn | Nara |
| PR7 | Release preparation: E2E journey, README, full run | Nara | Nitithorn |
| PR8 | Release to `main` and tag | Nitithorn | Nara |

---

## Sprint 2 — Core expansion
**Goal:** participants can manage goals over time and understand their history: revise, pause or archive goals without changing past progress, see entry and revision history, streaks, and weekly/monthly summaries.

| Item | Detail |
|---|---|
| Features | F-06 Goal revision, pause, archive · F-07 History and streak · F-08 Progress summaries |
| Requirements | FR-10..FR-13, BR-10, BR-11; (v0.2) BR-14, BR-15 added by the contracts |
| Contracts (v0.2) | `docs/sprints/sprint-2/F-06-goal-lifecycle.md`, `F-07-history-streak.md`, `F-08-summaries.md` — AC-40..AC-57, reviewed and merged before any Sprint 2 test or code |
| Dependencies | Sprint 1 goals, entries and progress calculation (F-03..F-05) and the Lab 7 entry correction (F-04 v1.2). F-07 and F-08 depend on F-06 (goal events); (v0.2) F-08 uses the day rule written in the F-07 contract, not F-07 code, so F-07 and F-08 can be built in parallel |
| Data changes (planned) | Goal target history (effective-from date) so past progress uses the target that applied on that day; goal status transitions `ACTIVE` ↔ `PAUSED`, `ACTIVE`/`PAUSED` → `ARCHIVED`. (v0.2) Realised as table `goal_events` (migration `20261130000000_goal_events`, with a backfill of one `CREATED` event per existing goal) |
| Integration and release (v0.2) | Feature branches → `staging/sprint-2` (created from `main` = `v0.3.1-lab7`); release PR `staging/sprint-2` → `main`, tag `v0.4.0-sprint2`, deployed by the Lab 5 pipeline |
| Completion outcome | Contracts written before implementation; all Sprint 2 AC verified; Sprint 1 regression passing; reviewed Sprint 2 release |
| Checkpoint | Deliverable 2 (Sprint 2 complete) |

**Roles swap:** in Sprint 2 the member who did not author a related Sprint 1 feature authors the new one where possible (e.g. Nara authors F-06 goal revision, which builds on Nitithorn's F-03), so neither member keeps a fixed area.

**Delivery order (v0.2):**

| PR | Issue | Content | Author | Reviewer (merges) |
|---|---|---|---|---|
| D2-PR-1 | #109 | Sprint 2 contracts and baseline updates | Nitithorn | Nara |
| D2-PR-2 | #110 | Sprint 3 contracts and remaining-work list | Nara | Nitithorn |
| D2-PR-3 | #111 | F-06 goal revision, pause, archive | Nitithorn | Nara |
| D2-PR-4 | #112 | F-07 history and streak | Nara | Nitithorn |
| D2-PR-5 | #113 | F-08 summaries (+ Sprint 2 E2E journey) | Nitithorn | Nara |
| REL-S2 | #115 | Release `staging/sprint-2` → `main`, tag `v0.4.0-sprint2` | Nara | Nitithorn |

Allocation change (v0.2): F-06 is authored by Nitithorn instead of Nara, because F-06 must be ready first (F-07 and F-08 depend on it) and Nara writes F-07 and the Sprint 3 feature F-09; the authorship of the Sprint 2 code still alternates (Nitithorn F-06, F-08; Nara F-07) and every PR is reviewed and merged by the other member. Agreed by both members before this PR; confirmed in the review of D2-PR-1.

---

## Sprint 3 — Remaining features, integration and hardening
**Goal:** complete the product and make it robust: reminder schedule placeholders, error handling and usability improvements, authorization review of every endpoint added since Sprint 1, regression tests and defect fixes.

| Item | Detail |
|---|---|
| Features | F-09 Reminder schedule placeholders · CC-05 hardening, usability and regression |
| Requirements | FR-14, BR-12; (v0.3) BR-16 added by the contracts; all NFR re-checked on the final version |
| Contracts (v0.3) | `docs/sprints/sprint-3/F-09-reminders.md` (AC-58..AC-63) and `CC-05-hardening.md` (AC-64..AC-67), reviewed and merged before any F-09 test or code |
| Dependencies | F-03 and F-06 (goal status) for reminders; all earlier features for hardening |
| Integration and release (v0.3) | F-09 branch → `staging/sprint-3`; release candidate `v0.5.0-rc1` (REL-RC) |
| Remaining work (v0.3) | `docs/sprints/sprint-3/remaining-work.md` lists every open feature, defect and debt item with status, action, owner and target date |
| Completion outcome | All baseline requirements implemented or explicitly reported; full regression suite passing on the final release; remaining defects and debt listed |
| Checkpoint | Progress shown at Deliverable 2; completed for the final delivery |

**Delivery order (v0.3):**

| PR | Issue | Content | Author | Reviewer (merges) |
|---|---|---|---|---|
| D2-PR-2 | #110 | Sprint 3 contracts and remaining-work list | Nara | Nitithorn |
| D2-PR-6 | #114 | F-09 reminders (into `staging/sprint-3`) | Nitithorn | Nara |
| REL-RC | #116 | Release candidate `v0.5.0-rc1` (the version that is submitted) | Nitithorn | Nara |

Allocation change (v0.3): F-09 is authored by Nitithorn instead of Nara, agreed by both members; Nara reviews and merges. Authors still alternate across PRs.

**Final delivery (v0.4).** One release on `main` after Deliverable 2: `v1.0.0`. Dates are in `docs/sprints/sprint-3/remaining-work.md`.

| PR | Issue | Content | Author | Reviewer (merges) |
|---|---|---|---|---|
| FD-PR-0 | #131 | CC-05 v1.1, remaining-work v1.4, Deliverable 2 and Lab 7 leftovers | Nitithorn | Nara |
| FD-PR-4 | #134 | Final UAT cases and partner handoff | Nitithorn | Nara |
| FD-PR-1 | #132 | TEST-64, TEST-65 | Nara | Nitithorn |
| FD-PR-2 | #133 | TEST-66 | Nitithorn | Nara |
| FD-PR-7 | #137 | Final baseline of README, SRS, SDS, Product DoD | Nara | Nitithorn |
| FD-PR-5 | #135 | Final results before the release | Nitithorn | Nara |
| REL | #136 | Release `staging/sprint-3` → `main`, tag `v1.0.0` | Nitithorn | Nara |
| FD-PR-6 | #135 | Results obtained on `v1.0.0` (into `staging/sprint-3` only) | Nitithorn | Nara |

FD-PR-3 is not used: it was reserved for a fix of TD-1, which is a documented limitation (CC-05 v1.1 §1.3). Accepted partner findings get their own `fix/` PR, reviewed by the other member.

Question Q-03 (whether Sprint 3 needs an additional feature) was **not asked**; the team decision is the scope above (v0.4). An added feature would be recorded as an approved change in `docs/traceability.md` §6.
