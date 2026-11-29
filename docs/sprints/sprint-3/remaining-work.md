# Remaining Work and Plan

| Version | Date | Author | Reviewer | Change |
|---|---|---|---|---|
| 1.0 | 2026-11-29 | Nara Kosiyaporn | Nitithorn Ketkaew | First list of the work that remains after Deliverable 2 (D2-PR-2, Issue #110) |
| 1.1 | 2026-11-29 | Nitithorn Ketkaew | Nara Kosiyaporn | F-06, F-07, F-08 status → tested (D2-PR-5, Issue #113); F-08 row says Summary card (contract v1.1) |
| 1.2 | 2026-11-29 | Nitithorn Ketkaew | Nara Kosiyaporn | F-06..F-08 accepted and REL-S2 done (`v0.4.0-sprint2`); F-09 status → tested (D2-PR-6, Issue #114) |
| 1.3 | 2026-11-29 | Nitithorn Ketkaew | Nara Kosiyaporn | Target dates agreed by both members (none were set before); `v0.5.0-rc1` released and checked on the live app (#129, #116); F-09 in the candidate; CC-05 split into its AC rows; Q-01..Q-03 row added; dependencies stated |

This list names every feature, defect and debt item that is not finished, what is left to do, who owns it and the date it must be done by. IDs are the real IDs used in `docs/features.md`, `docs/traceability.md` and the Issues.

**Status words:** *planned* (contract or allocation only) · *in progress* (RED tests committed, implementation open) · *implemented* (code merged into the sprint staging branch) · *tested* (all its AC tests executed and passing at a recorded commit) · *accepted* (released on `main` after review and, where applicable, partner UAT).

**Target dates (agreed by both members, v1.3):** the 1–11 December exams leave only bounded work. Bounded tests, debt decisions and UAT cases are due **3 December**; the final regression, partner re-test results and the video **12 December**; the final release **13 December**. Main product workflows were complete on 29 November. A later change of a row is recorded as a new version of this file, with the reason.

| Feature or defect (actual ID) | Current status | Remaining action | Owner and target |
|---|---|---|---|
| F-06 Goal revision, pause and archive (AC-40..AC-47, Issue #111) | accepted — released in `v0.4.0-sprint2` (`268e697`, #125) | — (regression in every later PR) | Nitithorn Ketkaew · done |
| F-07 History and streak (AC-48..AC-52, Issue #112) | accepted — released in `v0.4.0-sprint2` (`268e697`, #125) | — (regression in every later PR) | Nara Kosiyaporn · done |
| F-08 Progress summaries (AC-53..AC-57, TEST-E2E-S2, Issue #113) | accepted — released in `v0.4.0-sprint2` (`268e697`, #125) | — (regression in every later PR) | Nitithorn Ketkaew · done |
| Release `v0.4.0-sprint2` (REL-S2, Issue #115) | done — #125 merged as `268e697`, tag `v0.4.0-sprint2`, Deploy demo `46247597212`, revision `sf4618437-00015-6dz`, migration `20261130000000_goal_events` applied | sign-in checks of Sprint 2 on the live app run together with PD-RC (#116) | Nara Kosiyaporn · done |
| F-09 Reminder schedule placeholders (AC-58..AC-63, TEST-E2E-S3, Issue #114) | tested — AC-58..AC-63 and TEST-E2E-S3 pass at `4b96d8c`; in the candidate `v0.5.0-rc1` (`5cddcab`, #129); live checks PD-RC-6/7 passed | partner re-test and final regression; accepted with the final release | Nitithorn Ketkaew · 13 Dec |
| Release candidate `v0.5.0-rc1` (REL-RC, Issue #116) | done — #129 merged as `5cddcab`, tag `v0.5.0-rc1`, Deploy demo `46255963045`, revision `sf4618437-00016-zzs`, migration `20261130000100_reminders` applied; PD-RC-1..PD-RC-10 and the Sprint 2 sign-in checks passed | — (no merge into `main` before grading) | Nitithorn Ketkaew (author), Nara Kosiyaporn (review) · done |
| CC-05 AC-64 route matrix (Issue #117) | in progress — TEST-04 covers every protected route, incl. the 4 reminder routes | TEST-64 role × route matrix (`docs/sprints/sprint-3/CC-05-hardening.md`) | Nara Kosiyaporn · 3 Dec |
| CC-05 AC-65 error shapes (Issue #117) | in progress — TEST-29 runs in every PR | TEST-65: every error code in use returns the error shape | Nara Kosiyaporn · 3 Dec |
| CC-05 AC-66 new screens: states and layout (Issue #117) | in progress — loading / empty / error states tested in the F-06..F-09 component tests | TEST-66 layout E2E at 375 / 1280 px for goal controls, Goal history, Summary, Reminders, Today's schedule | Nitithorn Ketkaew · 3 Dec |
| CC-05 AC-67 final regression and clean clone (Issue #117) | planned | full suites on the final commit; clean clone by the member who did not write the release | Nitithorn Ketkaew (run), Nara Kosiyaporn (clean clone) · 12 Dec |
| TD-1 (window value 6 duplicated) | open | One shared constant per side, or documented limitation, with a decision | Nitithorn Ketkaew · 3 Dec |
| TD-2 (revisions without paging) | open | Add a limit, or document the limitation, with a decision | Nara Kosiyaporn · 3 Dec |
| TD-4 (layout E2E can fail only on the Linux CI fonts) | open | Fix the tolerance, or document the limitation, with a decision | Nitithorn Ketkaew · 12 Dec |
| TD-5 (deploy smoke test skips sign-in) | open (D2 live checks signed in by hand) | Add a sign-in step, or document the limitation, with a decision | Nara Kosiyaporn · 12 Dec |
| TD-6 (UAT cases do not cover corrections) | open | Add UAT cases for corrections, goal changes, history, summaries and reminders | Nitithorn Ketkaew · 3 Dec |
| Partner UAT re-test of Sprint 2 and Sprint 3 | planned | Hand the partner team the release candidate and the new UAT cases; record results and triage any finding | Both · hand-over 3 Dec, results 12 Dec |
| Final video | planned | Script, record and check the demonstration against the final release | Both · 12 Dec |
| Final release (final tag after `v0.5.0-rc1`) | planned | Release PR, CI, deploy, tag and post-deploy checks after the final regression (AC-67) | Nitithorn Ketkaew (author), Nara Kosiyaporn (review) · 13 Dec |
| Q-01..Q-03 (open questions in `docs/srs.md` §6.2) | open — the documented decisions D-05, D-08, D-15 are used | Ask the TA once; update the SRS only if an answer changes a decision | Nitithorn Ketkaew · 12 Dec |

TD-3 is not listed: it is closed by F-06 (BR-15, AC-45), released in `v0.4.0-sprint2`.


**Dependencies:** TEST-64, TEST-65, TEST-66 and the debt decisions (3 Dec) come before the final regression (12 Dec); the TD-6 UAT cases come before the partner hand-over (3 Dec); the final regression and the re-test results come before the final release (13 Dec).
