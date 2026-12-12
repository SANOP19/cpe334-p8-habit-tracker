# HabitPulse — Final defect and debt register

| Version | Date | Author | Reviewer | Change |
|---|---|---|---|---|
| 1.0 | 2026-12-12 | Nitithorn Ketkaew | Nara Kosiyaporn | First version before the final release (FD-PR-5, Issue #135): every defect found since Sprint 1 and every debt item, with its final status at the code freeze `1f76755` |
| 1.1 | 2026-12-12 | Nitithorn Ketkaew | Nara Kosiyaporn | Status after the release `v1.0.0` (Issue #135): full suites repeated on the tag, live checks and partner re-test `CP-F2` without a defect; limitation L-3 added |

Every defect and debt item recorded for the product, from the Lab 6 audit to the release `v1.0.0`. Sources: the Issues named in each row, `docs/traceability.md` §7–§10, `docs/labs/lab-06/triage.md`, `docs/sprints/sprint-3/CC-05-hardening.md` §1.3 and `docs/sprints/sprint-3/remaining-work.md`.

**Final regression** = full suites at the code freeze `1f76755`: server 136, client 52, E2E 29 passed, 0 failed, 0 skipped (`docs/evidence/final/regression-1f76755.txt`). Every regression test written for a defect below is part of these suites. The product code at `1f76755` is the same as in `v0.5.0-rc1` (`docs/evidence/final/diff-rc-final.txt`).

**Final partner UAT** (run `CP-F1`, `v0.5.0-rc1`, CPMS, 11 Dec 2026): 10 required cases, 10 PASS, **no finding**, decision *accepted* (`docs/uat/uat-cases-final.md` §3–§4.1). Run `CP-F2` on `v1.0.0` (12 Dec 2026): UAT-01, UAT-11, UAT-15 PASS, no finding, *accepted* (§3.1, §4). So no new defect is open.

**On the final release `v1.0.0`** (`4832c51`): the full suites passed again with the same counts in two clean clones, so every re-test result below also holds for `v1.0.0`; the live checks PD-F-1..PD-F-8 passed and gave one minor observation, L-3 (`docs/evidence/final/clean-clone-v1.0.0.txt`, `docs/evidence/final/v1.0.0-checks.md`).

**Blocker** = would stop the final release or make a requirement fail.

## 1. Defects

All defects are closed. Each was corrected with a failing test first (except #66, a text correction).

| ID (Issue) | Found by | Severity | Affected behaviour | Status | Fixed in | Re-test | Impact now | Next action | Blocker |
|---|---|---|---|---|---|---|---|---|---|
| KI-1 (#59) | Product Team audit, Lab 6 | Minor | Ids above 2147483647 returned 500 instead of 404 / 422 | Closed | `v0.2.1-lab6` | TEST-L6-59a..d; PASS in the final regression | None | — | No |
| KI-2 (#60) | Product Team audit, Lab 6 | Minor | A JSON body over 100 KB returned 500 | Closed | `v0.2.1-lab6` | TEST-L6-60; PASS in the final regression | None | — | No |
| KI-3 (#61) | Product Team audit, Lab 6 | Minor | The log form's date default and limits followed the device timezone, not Asia/Bangkok | Closed | `v0.2.1-lab6` | TEST-L6-61; PASS in the final regression | None | — | No |
| KI-4 (#62) | Product Team audit, Lab 6 | Minor | Notes longer than 500 characters were stored | Closed | `v0.2.1-lab6` | TEST-L6-62; PASS in the final regression | None | — | No |
| KI-5 (#63) | Product Team audit, Lab 6 | Minor | A non-string note was stored as null with 201 | Closed | `v0.2.1-lab6` | TEST-L6-63; PASS in the final regression | None | — | No |
| KI-6 (#64) | Product Team audit, Lab 6 | Minor | After saving an older date the entry list was not newest date first until reload | Closed | `v0.2.1-lab6` | TEST-L6-64; PASS in the final regression | None | — | No |
| KI-7 (#65) | Product Team audit, Lab 6 | Minor | Save entry showed "Saving..." instead of the loading state; the date was not a badge | Closed | `v0.2.1-lab6` | TEST-L6-65; PASS in the final regression | None | — | No |
| KI-8 (#66) | Product Team audit, Lab 6 | Cosmetic (contract text) | The F-02 contract said the empty state points "below"; the form is above | Closed | `v0.2.1-lab6` (F-02 v1.1) | Text only; the code was already right | None | — | No |
| KI-9 (#75) | Product Team dry run, Lab 6 | Minor | A 500-character note without spaces widened the goal card and the page | Closed | `v0.2.2-lab6` | TEST-L6-75; PASS in the final regression | None | — | No |
| KI-10 (#79) | Product Team live check, Lab 6 | Minor | At 375 px the header did not fit and the page scrolled sideways | Closed | `v0.2.3-lab6` | TEST-L6-79; PASS in the final regression | None | — | No |
| EXP-01 (#86) | Partner team CPMS, Lab 6 UAT | Minor | A template with a negative minimum (e.g. −10..0) could be published although no goal could be set on it | Closed | `v0.2.4-lab6` (F-02 v1.2) | Partner re-test PASS on `v0.2.5-lab6`; TEST-L6-86, TEST-UI-L6-86 PASS in the final regression | None | — | No |
| EXP-02 (#87) | Partner team CPMS, Lab 6 UAT | Minor | A value just below the target (9.99999999999 of 10) showed 100 % while not achieved | Closed | `v0.2.4-lab6` | Partner re-test PASS on `v0.2.5-lab6`; TEST-L6-87 PASS in the final regression | None | — | No |
| EXP-03 (#88) | Partner team CPMS, Lab 6 UAT | Minor | A long template name or unit without spaces overflowed the template and goal cards | Closed | `v0.2.4-lab6` | Partner re-test PASS on `v0.2.5-lab6`; TEST-L6-88 PASS in the final regression | None | — | No |
| O-11 (#94) | Product Team, review of PR #91 | Minor | At 375 px a long display name pushed the role label and Sign out off screen | Closed | `v0.2.5-lab6` | TEST-L6-94; PASS in the final regression | None | — | No |
| O-L7-1 (#105) | Product Team post-deploy check of `v0.3.0-lab7` | Minor | After a 409 `STALE_ENTRY` the reloaded row kept the old percent until the next save or reload | Closed | `v0.3.1-lab7` | TEST-39d (extended); PASS in the final regression | None | — | No |

## 2. Technical debt and documented limitations

| ID | Severity | Affected behaviour | Status | Fixed in | Re-test | Impact | Next action | Owner | Blocker |
|---|---|---|---|---|---|---|---|---|---|
| TD-1 | Low | The back-dating window value 6 is written in three places (server POST and PATCH, client) | Open — documented, not fixed (CC-05 v1.1 §1.3) | — | Boundaries tested: TEST-19b, TEST-35a, TEST-35b PASS in the final regression | A future change of the window must be made in every place; behaviour is correct today | One shared constant per side when the window rule changes | Nitithorn Ketkaew | No |
| TD-2 | Low | Revisions of an entry are returned without paging | Open — documented, not fixed (CC-05 v1.1 §1.3) | — | — | Corrections are possible only inside the 7-day window, but their number is not limited, so one entry with very many corrections gives a long answer | Add a limit or paging if such entries appear | Nara Kosiyaporn | No |
| TD-3 | — | Open question of the Lab 7 impact analysis: may an entry of a paused or archived goal be corrected? | Closed by F-06 (BR-15, AC-45) | `v0.4.0-sprint2` | TEST-45a PASS in the final regression | None | — | Nitithorn Ketkaew | No |
| TD-4 | Low | The layout E2E tests depend on the fonts of the machine, so a layout defect may show only on the Linux CI | Mitigated — process step done before PR #141 (Linux Playwright image run, `docs/evidence/CC-05/test-66-run.txt` §2); the font dependence stays | — | CI runs every E2E on Linux before a merge | A layout defect can appear only after a push; it cannot reach a merge unseen | Keep running the layout specs in the Linux image before pushing layout changes | Nitithorn Ketkaew | No |
| TD-5 | Low | The deploy smoke test does not sign in (the optional login step expects a bearer token; the app uses a session cookie) | Open — documented, not fixed (CC-05 v1.1 §1.3) | — | Sign-in covered by the CI tests and by the manual post-deployment checks of each release (PD-F on `v1.0.0`: sign-in of all three accounts worked, 12 Dec) | A broken sign-in after deploy would be found by the manual checks, not by the pipeline | Change the step to the session cookie with a test account from the secret store | Nara Kosiyaporn | No |
| TD-6 | — | The UAT cases did not cover corrections and the Sprint 2–3 features | Closed — UAT-10..UAT-16 (#134, PR #140) | `docs/uat/uat-cases-final.md` v1.0 | Partner runs `CP-F1` (10/10 PASS) and `CP-F2` (3/3 PASS) used them | None | — | Nitithorn Ketkaew | No |
| D2-6 | — | SDS §3.2 sign-out diagram did not render (Deliverable 2 review) | Closed — SDS 0.10 (#131, PR #138) | `staging/sprint-3` `05bbb36` | Diagram renders on GitHub | None | — | Nitithorn Ketkaew | No |
| D2-7 | — | The root `package-lock.json` listed an unused `@prisma/client` (Deliverable 2 review) | Closed — entry removed (#131, PR #138) | `staging/sprint-3` `05bbb36` | Final regression; diff report shows only these 19 lines removed | None (the image installs only `server/` and `client/` packages) | — | Nitithorn Ketkaew | No |
| L-1 | — | Reminders are shown in the app only; nothing is sent | By design (BR-12, out of scope) | — | TEST-62 PASS in the final regression | Participants must open the app to see today's reminders | — | — | No |
| L-2 | — | The Summary card and Today's schedule are loaded with the Goals page; after an entry or a goal change they show the new values after a reload (adding or deleting a reminder updates Today's schedule at once) | Known limitation (`docs/uat/handoff-final.md` §8, `docs/uat/uat-cases-final.md` §0) | — | UAT cases tell testers to reload | A participant must reload to see the new totals | — | — | No |
| L-3 | Low | An open Goal history panel keeps its old values after an entry correction or a target change; it is loaded only when it is opened (`client/src/components/GoalHistory.tsx`) | Known limitation, found in the live checks of `v1.0.0` (12 Dec); not fixed in this release | — | Closing and opening the panel shows the new values (PD-F, `docs/evidence/final/v1.0.0-checks.md` §4) | A participant can see an old streak or target in the open panel; the goal card and the stored data are correct | Load the history again after a change of the goal or an entry | — | No |
