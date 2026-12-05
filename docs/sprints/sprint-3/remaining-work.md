# Remaining Work and Plan

| Version | Date | Author | Reviewer | Change |
|---|---|---|---|---|
| 1.0 | 2026-11-29 | Nara Kosiyaporn | Nitithorn Ketkaew | First list of the work that remains after Deliverable 2 (D2-PR-2, Issue #110) |
| 1.1 | 2026-11-29 | Nitithorn Ketkaew | Nara Kosiyaporn | F-06, F-07, F-08 status → tested (D2-PR-5, Issue #113); F-08 row says Summary card (contract v1.1) |
| 1.2 | 2026-11-29 | Nitithorn Ketkaew | Nara Kosiyaporn | F-06..F-08 accepted and REL-S2 done (`v0.4.0-sprint2`); F-09 status → tested (D2-PR-6, Issue #114) |
| 1.3 | 2026-11-29 | Nitithorn Ketkaew | Nara Kosiyaporn | Target dates agreed by both members (none were set before); `v0.5.0-rc1` released and checked on the live app (#129, #116); F-09 in the candidate; CC-05 split into its AC rows; Q-01..Q-03 row added; dependencies stated |
| 1.4 | 2026-12-03 | Nitithorn Ketkaew | Nara Kosiyaporn | Final Delivery plan (Issue #131). **Dates changed:** the items due 3 Dec were not done by then and move to 6–8 Dec, because the work starts after the plan was agreed on 3 Dec, during the exams; partner results 11 Dec; the final release moves from 13 to **12 Dec**, because the final evidence and the video must come from the deployed final version. Clean clone: primary run by Nitithorn (Nara writes the README). Decisions on TD-1, TD-2, TD-4, TD-5 recorded. Q-01..Q-03 closed without asking. Issues #131–#137 and rows for the final documents added |

This list names every feature, defect and debt item that is not finished, what is left to do, who owns it and the date it must be done by. IDs are the real IDs used in `docs/features.md`, `docs/traceability.md` and the Issues.

**Status words:** *planned* (contract or allocation only) · *in progress* (RED tests committed, implementation open) · *implemented* (code merged into the sprint staging branch) · *tested* (all its AC tests executed and passing at a recorded commit) · *accepted* (released on `main` after review and, where applicable, partner UAT).

**Target dates (agreed by both members, v1.4):** the 1–11 December exams leave only bounded work. Contract update and UAT cases **6 December**; CC-05 tests **8 December** (latest 11 December, before the code freeze); partner results and README / SRS / SDS **11 December**; final regression, release, live checks and video **12 December**; report **13 December**. The partner dates are our proposal and follow the partner team's answer. The order is fixed: UAT cases → partner hand-over → partner results → code freeze → release → live checks and video → report. Main product workflows were complete on 29 November. A later change of a row is recorded as a new version of this file, with the reason.

| Feature or defect (actual ID) | Current status | Remaining action | Owner and target |
|---|---|---|---|
| F-06 Goal revision, pause and archive (AC-40..AC-47, Issue #111) | accepted — released in `v0.4.0-sprint2` (`268e697`, #125) | — (regression in every later PR) | Nitithorn Ketkaew · done |
| F-07 History and streak (AC-48..AC-52, Issue #112) | accepted — released in `v0.4.0-sprint2` (`268e697`, #125) | — (regression in every later PR) | Nara Kosiyaporn · done |
| F-08 Progress summaries (AC-53..AC-57, TEST-E2E-S2, Issue #113) | accepted — released in `v0.4.0-sprint2` (`268e697`, #125) | — (regression in every later PR) | Nitithorn Ketkaew · done |
| Release `v0.4.0-sprint2` (REL-S2, Issue #115) | done — #125 merged as `268e697`, tag `v0.4.0-sprint2`, Deploy demo `46247597212`, revision `sf4618437-00015-6dz`, migration `20261130000000_goal_events` applied | sign-in checks of Sprint 2 on the live app run together with PD-RC (#116) | Nara Kosiyaporn · done |
| F-09 Reminder schedule placeholders (AC-58..AC-63, TEST-E2E-S3, Issue #114) | tested — AC-58..AC-63 and TEST-E2E-S3 pass at `4b96d8c`; in the candidate `v0.5.0-rc1` (`5cddcab`, #129); live checks PD-RC-6/7 passed | partner re-test and final regression; accepted with the final release | Nitithorn Ketkaew · 12 Dec |
| Release candidate `v0.5.0-rc1` (REL-RC, Issue #116) | done — #129 merged as `5cddcab`, tag `v0.5.0-rc1`, Deploy demo `46255963045`, revision `sf4618437-00016-zzs`, migration `20261130000100_reminders` applied; PD-RC-1..PD-RC-10 and the Sprint 2 sign-in checks passed | — (the submitted version; no merge into `main` before the one final release on 12 Dec, whose PR and tag message state that it follows `v0.5.0-rc1`) | Nitithorn Ketkaew (author), Nara Kosiyaporn (review) · done |
| CC-05 AC-64 route matrix (Issues #117, #132) | in progress — TEST-04 covers every protected route, incl. the 4 reminder routes | TEST-64 role × route matrix and mutation check (`docs/sprints/sprint-3/CC-05-hardening.md` v1.1) | Nara Kosiyaporn · 8 Dec (was 3 Dec) |
| CC-05 AC-65 error shapes (Issues #117, #132) | in progress — TEST-29 runs in every PR | TEST-65: every error code listed in AC-65 returns the error shape | Nara Kosiyaporn · 8 Dec (was 3 Dec) |
| CC-05 AC-66 new screens: states and layout (Issues #117, #133) | in progress — loading / empty / error states tested in the F-06..F-09 component tests | TEST-66 layout E2E at 375 / 1280 px for goal controls, Goal history, Summary, Reminders, Today's schedule | Nitithorn Ketkaew · 8 Dec (was 3 Dec) |
| CC-05 AC-67 final regression and clean clone (Issues #117, #135) | planned | full suites on the final commit; clean clone at the final tag, README only | Nitithorn Ketkaew (run, primary clean clone), Nara Kosiyaporn (second clean clone) · 12 Dec |
| TD-1 (window value 6 duplicated) | documented limitation (decision in CC-05 v1.1 §1.3) | — (listed in the final debt register) | Nitithorn Ketkaew · decided 3 Dec |
| TD-2 (revisions without paging) | documented limitation (decision in CC-05 v1.1 §1.3, confirmed by the owner in the review of the #131 PR) | — (listed in the final debt register) | Nara Kosiyaporn · 6 Dec (was 3 Dec) |
| TD-4 (layout E2E can fail only on the Linux CI fonts) | open — process step decided (CC-05 v1.1 §1.3) | Run the layout specs in a Linux Playwright image before the TEST-66 PR (#133) is pushed; the font dependence stays a documented limitation | Nitithorn Ketkaew · 8 Dec (was 12 Dec) |
| TD-5 (deploy smoke test skips sign-in) | documented limitation (decision in CC-05 v1.1 §1.3, confirmed by the owner in the review of the #131 PR); live checks sign in by hand | — (listed in the final debt register) | Nara Kosiyaporn · 6 Dec (was 12 Dec) |
| TD-6 (UAT cases do not cover corrections; Issue #134) | open | UAT-10..UAT-16 for corrections, goal changes, history, summaries, reminders, access and the Lab 6 findings | Nitithorn Ketkaew · 6 Dec (was 3 Dec) |
| D2-6, D2-7, Lab 7 evidence (Issue #131) | fixed with this version: SDS §3.2 sign-out diagram renders (SDS 0.10); root `package-lock.json` no longer lists `@prisma/client`; two Lab 7 text records added under `docs/evidence/lab-07/` | — | Nitithorn Ketkaew · 6 Dec |
| Partner UAT re-test of Sprint 2 and Sprint 3 | planned | Hand the partner team `v0.5.0-rc1` and the new UAT cases; record results and the written acceptance decision, triage any finding | Both · hand-over 6 Dec (was 3 Dec), results 11 Dec (was 12 Dec) |
| Final baseline of README, SRS, SDS, Product DoD (Issue #137) | planned | Documents brought to the final state before the code freeze | Nara Kosiyaporn · 11 Dec |
| Final results: traceability, defect and debt register, UAT record (Issue #135) | planned | One PR before the release and one after it (results obtained on the final tag) | Nitithorn Ketkaew · 12–13 Dec |
| Final video | planned | Script, record and check the demonstration against the final release | Both · 12 Dec |
| Final release `v1.0.0` (Issue #136) | planned | Release PR, CI, deploy, tag and post-deploy checks after the final regression (AC-67) | Nitithorn Ketkaew (author), Nara Kosiyaporn (review, merges) · 12 Dec (was 13 Dec) |
| Q-01..Q-03 (open questions in `docs/srs.md` §6.2) | closed — **not asked**; the team decisions D-05, D-08, D-15 are used. They were not confirmed by the TA | SRS §6.2 states this (SRS 0.6, Issue #137) | Nara Kosiyaporn · 11 Dec (was Nitithorn Ketkaew, 12 Dec) |

TD-3 is not listed: it is closed by F-06 (BR-15, AC-45), released in `v0.4.0-sprint2`.

**Dependencies:** CC-05 v1.1 (#131) comes before TEST-64, TEST-65 and TEST-66; the TD-6 UAT cases (#134) come before the partner hand-over; no deployment while the partner team is testing; the CC-05 tests, accepted defect fixes and the final baseline documents (#137) come before the code freeze; the final regression and the partner results come before the final release (#136).
