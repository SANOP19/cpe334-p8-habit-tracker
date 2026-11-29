# Remaining Work and Plan

| Version | Date | Author | Reviewer | Change |
|---|---|---|---|---|
| 1.0 | 2026-11-29 | Nara Kosiyaporn | Nitithorn Ketkaew | First list of the work that remains after Deliverable 2 (D2-PR-2, Issue #110) |
| 1.1 | 2026-11-29 | Nitithorn Ketkaew | Nara Kosiyaporn | F-06, F-07, F-08 status → tested (D2-PR-5, Issue #113); F-08 row says Summary card (contract v1.1) |
| 1.2 | 2026-11-29 | Nitithorn Ketkaew | Nara Kosiyaporn | F-06..F-08 accepted and REL-S2 done (`v0.4.0-sprint2`); F-09 status → tested (D2-PR-6, Issue #114) |

This list names every feature, defect and debt item that is not finished, what is left to do, who owns it and the date it must be done by. IDs are the real IDs used in `docs/features.md`, `docs/traceability.md` and the Issues.

**Status words:** *planned* (contract or allocation only) · *in progress* (RED tests committed, implementation open) · *implemented* (code merged into the sprint staging branch) · *tested* (all its AC tests executed and passing at a recorded commit) · *accepted* (released on `main` after review and, where applicable, partner UAT).

**Target dates:** the dates below are **to be agreed by both members** and filled in before the Deliverable 2 PDF; the handout requires a date in every row and a plan that works around the 1–11 December exams. Until then the cell says "to agree".

| Feature or defect (actual ID) | Current status | Remaining action | Owner and target |
|---|---|---|---|
| F-06 Goal revision, pause and archive (AC-40..AC-47, Issue #111) | accepted — released in `v0.4.0-sprint2` (`268e697`, #125) | — (regression in every later PR) | Nitithorn Ketkaew · done |
| F-07 History and streak (AC-48..AC-52, Issue #112) | accepted — released in `v0.4.0-sprint2` (`268e697`, #125) | — (regression in every later PR) | Nara Kosiyaporn · done |
| F-08 Progress summaries (AC-53..AC-57, TEST-E2E-S2, Issue #113) | accepted — released in `v0.4.0-sprint2` (`268e697`, #125) | — (regression in every later PR) | Nitithorn Ketkaew · done |
| Release `v0.4.0-sprint2` (REL-S2, Issue #115) | done — #125 merged as `268e697`, tag `v0.4.0-sprint2`, Deploy demo `46247597212`, revision `sf4618437-00015-6dz`, migration `20261130000000_goal_events` applied | sign-in checks of Sprint 2 on the live app run together with PD-RC (#116) | Nara Kosiyaporn · done |
| F-09 Reminder schedule placeholders (AC-58..AC-63, TEST-E2E-S3, Issue #114) | tested — AC-58..AC-63 and TEST-E2E-S3 pass at `4b96d8c` (contract v1.1, #126) | review and merge D2-PR-6 into `staging/sprint-3`; release in `v0.5.0-rc1` | Nitithorn Ketkaew · to agree |
| CC-05 Hardening, usability and regression (AC-64..AC-67) | planned — contract `docs/sprints/sprint-3/CC-05-hardening.md` v1.0 (this PR); TEST-04 list grows in each feature PR | TEST-64 route matrix, TEST-65 error shapes, TEST-66 layout at 375 / 1280 px, final regression and clean clone (AC-67) | Both — Nara Kosiyaporn (TEST-64, TEST-65), Nitithorn Ketkaew (TEST-66, AC-67) · to agree |
| TD-1 (window value 6 duplicated) | open | One shared constant per side, or documented limitation, with a decision | Nitithorn Ketkaew · to agree |
| TD-2 (revisions without paging) | open | Add a limit, or document the limitation, with a decision | Nara Kosiyaporn · to agree |
| TD-4 (layout E2E can fail only on the Linux CI fonts) | open | Fix the tolerance, or document the limitation, with a decision | Nitithorn Ketkaew · to agree |
| TD-5 (deploy smoke test skips sign-in) | open | Add a sign-in step, or document the limitation, with a decision | Nara Kosiyaporn · to agree |
| TD-6 (UAT cases do not cover corrections) | open | Add UAT cases for corrections, goal changes, history, summaries and reminders | Nitithorn Ketkaew · to agree |
| Partner UAT re-test of Sprint 2 and Sprint 3 | planned | Hand the partner team the release candidate and the new UAT cases; record results and triage any finding | Both · to agree |
| Final video | planned | Script, record and check the demonstration against the final release | Both · to agree |
| Final release (`v0.5.0-rc1` and the final tag) | planned | Release candidate PR, full regression (AC-67), clean clone, tag and deploy | Nitithorn Ketkaew (author), Nara Kosiyaporn (review) · to agree |

TD-3 is not listed: it is closed by F-06 (BR-15, AC-45) once F-06 is tested.
