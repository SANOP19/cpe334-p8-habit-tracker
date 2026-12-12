# AI use declaration

Compiled for the Sprint 1 release (PR8). Sources: each PR's description and review. Both members inspected, ran and can explain every AI-assisted change before it was accepted; acceptance always required the teammate's review and the tests passing on a real PostgreSQL database.

## Tools
| Tool | Used by | Typical use |
|---|---|---|
| Claude Code | Nitithorn | Planning, drafting documents, contracts, tests and code; running tests, clean-clone and browser checks; drafting review comments |
| Antigravity | Nara | Drafting documents, contracts, tests and code; running checks; drafting review comments |

## By part
| Part / PR | Task assisted | Tool | Author | Reviewer |
|---|---|---|---|---|
| P0 · #2 | Project brief | Claude Code | Nitithorn | Nara |
| P1 · #12 | Server foundation: scaffolding, TDD tests, test harness | Antigravity | Nara | Nitithorn |
| P2 · #9 | Client foundation: tests and implementation | Claude Code | Nitithorn | Nara |
| P3a · #10 | SRS context, actors, scope, assumptions, decisions | Claude Code | Nitithorn | Nara |
| P3b · #13 | SRS FR / BR / NFR | Antigravity | Nara | Nitithorn |
| P4a · #14 | System SDS architecture, data model, auth lifecycle, configuration | Antigravity | Nara | Nitithorn |
| P4b · #11 | System SDS UI, API conventions, role matrix | Claude Code | Nitithorn | Nara |
| PR1 · #24 | Features, traceability, sprint plan, DoD; ID consistency check | Claude Code | Nitithorn | Nara |
| PR2 · #26 | F-01 contract, tests, implementation; defect fix #25; browser check | Claude Code | Nitithorn | Nara |
| PR3 · #27 | F-02 contract, tests, implementation, evidence | Antigravity | Nara | Nitithorn |
| PR4 · #28 | F-03 contract, tests, implementation; browser check | Claude Code | Nitithorn | Nara |
| PR5 · #29 | F-04 contract, tests, implementation, evidence | Antigravity | Nara | Nitithorn |
| PR6 · #30 | F-05 contract, tests, implementation; app check | Claude Code | Nitithorn | Nara |
| PR7 · #31 | E2E journey, README, restart check, root scripts | Antigravity | Nara | Nitithorn |
| PR8 | Release checks, traceability update, this declaration, release notes | Claude Code | Nitithorn | Nara |

## Reviews
| Reviews | Assistance | Reviewer |
|---|---|---|
| P1, P3b, P4a, PR3, PR5, PR7 (incl. three clean-clone runs) | Claude Code ran the tests, red-commit re-runs, probes and clean clones, and drafted the review text; the reviewer read and posted it | Nitithorn |
| P0, P2, P3a, P4b, PR1, PR2, PR4, PR6, PR8 | Antigravity ran checks and drafted reviews; reviewer inspected and posted (confirmed by Nara in the PR #32 review) | Nara |

## Lab 5 (deployment and CI/CD)
| Issue / PR | Task assisted | Tool | Author | Reviewer |
|---|---|---|---|---|
| #37 · PR #45 | `/api/ready`, serving the built client in production, env docs | Claude Code | Nitithorn | Nara |
| #38 · PR #46 | Dockerfile, Compose, adapted portal deploy files, offline deploy tests | Antigravity | Nara | Nitithorn |
| #39 · PR #47 | `ci-docker.yml` (`test-and-docker`), Dependabot, review follow-ups | Claude Code | Nitithorn | Nara |
| PR #48 | Release 1 description and commit-range check | Antigravity | Nara | Nitithorn |
| #41 · PR #50 | Merge-gate proof (one failing test, closed unmerged) | Claude Code | Nitithorn | — |
| #41 | Ruleset and environment `demo` settings, checked through the GitHub API | Claude Code | Nitithorn | Nara |
| #42 · PR #49 | Sync of `staging/lab-5` with `main` | Claude Code | Nitithorn | Nara |
| #42 · PR #51 | Visible release change, Validate-step fix in `deploy.yml` | Claude Code | Nitithorn | Nara |
| #44 · PR #52 | `docs/labs/lab-05/deployment.md`, this section | Claude Code | Nitithorn | Nara |
| #36, #40 | Portal connection, seed secrets, first deploy from Cloud Shell, C-04 | Antigravity explained each step and read logs; Nara ran every command and clicked every portal button | Nara | Nitithorn |
| #36, #40 | Checking the cloud evidence (resource names against `deploy.sh`, image digest against the commit, live URL probes) and drafting the check comments | Claude Code | Nitithorn | — |

Lab 5 limits on AI (in addition to the list below):
- No AI tool ran `gcloud`, `kit.sh` or `deploy.sh` against the cloud, clicked the portal's one-time "Create resources" button, or changed IAM, billing or the database.
- Seed passwords were typed by Nara at `kit.sh`'s hidden prompt and never given to an AI tool, an Issue or a screenshot.
- Deploy results were accepted only from recorded evidence: workflow runs, `gcloud ... describe` output and screenshots with the URL bar visible.

## Lab 6 (independent UAT and defect management)
Partner team: CPMS (Theme 6). The partner's own AI use is declared in their report.

### Product Team work on HabitPulse
| Issue / PR | Task assisted | Tool | Author | Reviewer |
|---|---|---|---|---|
| — | Lab 6 plan and the pre-UAT audit of Sprint 1 against the contracts that found KI-1..KI-8 | Claude Code | Nitithorn | Nara |
| #59–#66 · PR #69–#72 | Pre-UAT corrections KI-1..KI-8: RED tests, fixes, evidence, traceability §7 | Claude Code | Nitithorn | Nara |
| #75 · PR #76, #79 · PR #80 | KI-9 (found in the dry run), KI-10 (found in the live check) | Claude Code | Nitithorn | Nara |
| PR #68 | UAT finding Issue form | Claude Code | Nitithorn | Nara |
| PR #73, #77, #81, #92, #96 · #67, #74, #78, #82, #93, #97 | Release and sync PR texts, pre-release checks, deploy/digest/bundle checks, tags | Claude Code | Nitithorn | Nara (merged, ran `gcloud`) |
| PR #83 | UAT cases, Product Team dry run, live checks | Claude Code (dry run and live checks: Nitithorn signed in, Claude Code operated the browser) | Nitithorn | Nara |
| PR #84 | UAT handoff | Antigravity | Nara | Nitithorn |
| #86–#88 | Triage: local reproduction (temporary tests, deleted), classification and severity proposal, Issue replies | Claude Code | Nitithorn | Nara (checked the reasoning) |
| #87 · PR #89, #86 · PR #90 | Part D corrections (F-02 v1.2 contract change for #86) | Claude Code | Nitithorn | Nara |
| #88 · PR #91, #94 · PR #95 | Part D correction and the Product Team correction O-11 | Antigravity (from task prompts / Issue instructions prepared with Claude Code) | Nara | Nitithorn (review checks run and review / merge posted with Claude Code on Nitithorn's instruction) |
| — | Live check of `v0.2.5-lab6` before the partner's re-test | Claude Code operated the browser; Nitithorn signed in | Nitithorn | — |
| this PR | `docs/labs/lab-06/triage.md`, `version-table.md`, this section | Claude Code | Nitithorn | Nara |

### UAT of the partner's product (CPMS)
| Run / item | What the AI did | What the student did | Tester |
|---|---|---|---|
| NK1 (25 Nov), NK2 re-test (28 Nov) | Antigravity drove the browser through the cases and drafted the result rows and Issue comments | Nara reviewed every result and decided PASS/FAIL | Nara |
| YW1 (26 Nov) | UAT-01, UAT-02: Claude Code gave the next step, read the page and drafted rows; UAT-06: Claude Code operated the browser | Nitithorn clicked and typed in UAT-01/02, signed in to every account and decided PASS/FAIL | Nitithorn |
| YW2 exploratory, YW3 and YW4 re-tests (26–28 Nov) | Claude Code operated the browser, sent single API requests and measured layouts | Nitithorn signed in to every account and decided PASS/FAIL | Nitithorn |
| Coverage review (proposed YW-EX-01..06, which were then run in YW2) | Antigravity drafted the review | Nara checked it against the 50 ACs | Nara |
| Findings #38–#42, #45 and decision comments | Claude Code drafted the reports; screenshots checked byte for byte | Nitithorn and Nara reviewed every text before posting; both decided the decisions | Nitithorn, Nara |

Lab 6 limits on AI (in addition to the list below):
- Passwords were exchanged only privately between the teams (ours by direct message, the partner's in the team chat) and never put in Git, an Issue or a screenshot. In Nitithorn's runs Claude Code never typed or saw a password: Nitithorn signed in to every account. In Nara's runs (NK1, NK2) Nara typed the passwords; Antigravity did not type them.
- PASS/FAIL, triage decisions and both acceptance decisions were made by the students; every run record names the tester and says "AI-assisted".
- No AI tool deployed, merged into `main`, ran `gcloud` or changed the partner's data beyond normal user actions with our own run tags.

## Lab 7 (maintenance change: entry correction with revision history, Issue #99)
| Part / PR | Task assisted | Tool | Author | Reviewer |
|---|---|---|---|---|
| Plan | Choice of the change (after the instructor's announcement), complexity and scope, step plan, checks of the plan against the handout | Claude Code | Nitithorn | Nara |
| #99 | Change-request text; label, Issue and Nitithorn's approval comment posted with `gh` at Nitithorn's instruction (Nara posts Nara's own approval) | Claude Code | Nitithorn | Nara |
| PR-L7-1 | Contract revision (SRS 0.3, F-04 v1.2, F-05 v1.2, System SDS 0.5, brief, features, traceability 2.0) and `docs/labs/lab-07/impact-CR-99.md` | Claude Code | Nitithorn | Nara |
| PR-L7-2 | RED tests (`entry-correction.test.ts`) written from the merged contract and run before any implementation; migration generated with `prisma migrate diff`; PATCH and revisions routes; RED/GREEN/regression runs and evidence | Claude Code | Nitithorn | Nara |

| PR-L7-3 | UI and E2E RED tests (`entry-correction.test.tsx`, `entry-correction.spec.ts`), `GoalCard` edit/conflict/history UI, full regression runs, evidence and traceability 2.2 | Antigravity | Nara | Nitithorn |

## Deliverable 2 (Sprint 2 and Sprint 3 progress)
| Part / PR | Task assisted | Tool | Author | Reviewer |
|---|---|---|---|---|
| Plan | D2 plan from the handout, rebuilt after Lab 7; Issues #109–#117 created with `gh` at Nitithorn's instruction | Claude Code | Nitithorn | Nara |
| #118 (D2-PR-1) | Sprint 2 contracts F-06, F-07, F-08 and baseline updates (SRS 0.4, features 0.3, SDS 0.6, traceability 2.4) | Claude Code | Nitithorn | Nara |
| #119 (D2-PR-2) | Sprint 3 contracts F-09, CC-05 and the remaining-work list | Antigravity | Nara | Nitithorn |
| #120 | Contract fix F-06 v1.1 / F-05 v1.4 (progress keeps its shape), found while starting F-06 | Claude Code | Nitithorn | Nara |
| D2-PR-3 (F-06, #111) | RED tests written from the merged contract and run before any implementation; migration generated with `prisma migrate diff`; goal lifecycle routes, BR-15 checks, per-day target in progress, Goals page controls; RED/GREEN/regression/rollback runs and evidence | Claude Code | Nitithorn | Nara |
| D2-PR-5 (F-08, #113) | Contract fix #123 (Summary card, quiet states) found while writing the tests; RED tests from the merged contract run before implementation; `periods.ts`, summaries route, `SummaryCard.tsx`, Sprint 2 E2E journey; RED/GREEN runs and evidence | Claude Code | Nitithorn | Nara |
| D2-PR-6 (F-09, #114) | Contract fix #126 (Today's schedule section, quiet states, Reminders after entries) found before the tests; RED tests from the merged contract; migration, reminders routes with the goal row lock, `GoalReminders.tsx`, `TodaySchedule.tsx`, Sprint 3 E2E journey; lock and rollback checks; RED/GREEN runs and evidence | Claude Code | Nitithorn | Nara |
| D2-PR-4 (F-07, #112) | RED tests (`streak.test.ts`, `history.test.ts`, `history.test.tsx`, `TEST-04`) written from the merged contract and run before implementation; `calculateStreak`, `GET /api/goals/:id/history`, `GoalHistory.tsx`; RED/GREEN/regression runs, evidence and traceability 2.7 | Antigravity | Nara | Nitithorn |

## Final delivery (Sprint 3 hardening, final results and release)
| Part / PR | Task assisted | Tool | Author | Reviewer |
|---|---|---|---|---|
| Plan | Final Delivery plan from the handout (`FINAL_PLAN`, not in Git); Issues #131–#137 created with `gh` at Nitithorn's instruction | Claude Code | Nitithorn | Nara |
| #138 (FD-PR-0, #131) | CC-05 v1.1, remaining-work v1.4, D2-6 / D2-7 fixes | Claude Code | Nitithorn | Nara |
| #139 (FD-PR-1, #132) | TEST-64 / TEST-65 access and error matrix, local mutation check | Antigravity (Gemini), stated by Nara in the review of #144 | Nara | Nitithorn |
| #140 (FD-PR-4, #134) | Final UAT cases UAT-10..UAT-16, hand-over, dry run on the live app (operated by Claude Code in Nitithorn's signed-in browser) | Claude Code | Nitithorn | Nara |
| #141 (FD-PR-2, #133) | TEST-66 layout spec, Windows and Linux image runs, mutation check, evidence | Claude Code | Nitithorn | Nara |
| #142 (FD-PR-7, #137) | Final baseline of README, SRS 0.6, SDS 1.0, features, brief, Product DoD | Antigravity | Nara | Nitithorn |
| #144 (FD-PR-5, #135) | Final regression and diff report at the code freeze `1f76755`; traceability 3.0, features 0.10, remaining-work v1.5, register, UAT record from the partner's results | Claude Code | Nitithorn | Nara |
| #145 (release `v1.0.0`, #136) | Release PR text, annotated tag at Nitithorn's instruction, check of the deployment log; review and merge by Nara | Claude Code | Nitithorn | Nara |
| Checks on `v1.0.0` (#135, #136) | First clean clone and Docker Compose run; live checks PD-F-1..8 (Claude Code operated the browser; Nitithorn signed in to every account) | Claude Code | Nitithorn | Nara |
| FD-PR-6 (#135) | Results on `v1.0.0`: traceability 3.1, features 1.0, remaining-work 1.6, register 1.1, UAT record 1.2, evidence files | Claude Code | Nitithorn | Nara |

Reviews: for #139 and #142 Claude Code ran the checks (tests, README rehearsals from fresh clones, which found the `--prefix` install problem fixed in `32361bb`) and drafted the review text; Nitithorn read and posted it. Reviews by Nara: any assistance is stated by Nara.

The partner team's UAT results of run `CP-F1` (`docs/uat/uat-cases-final.md` §3–§4) were copied unchanged; Claude Code compared every observed value with the expected results, and Nitithorn checked the comparison. The results of run `CP-F2` (§3.1) were summarised in English by Claude Code from the partner's Thai record and compared with its images, logs and the live data. The partner team states that it ran `CP-F2` with Playwright controlled by Claude (§4.2).

**Exception to test-first in this phase:** TEST-64, TEST-65 and TEST-66 check behaviour that already existed, so they passed on their first run and have no `test(red)` commit. Instead, local mutation checks (a role guard or a wrapping style removed on purpose, then restored) showed that TEST-64 and TEST-66 can fail (`docs/evidence/CC-05/mutation-check.txt`, `docs/evidence/CC-05/test-66-run.txt`), as planned in CC-05 v1.1 §6; TEST-65 has no separate mutation check.

## What AI was not trusted with
- No secret was ever given to an AI tool; local passwords stay in `server/.env` (ignored by Git).
- "All tests pass" was never accepted from an AI statement: every result in the report comes from a recorded run (command, commit, counts) in `docs/evidence/`.
- Failing tests were committed and run before implementations, so AI could not write a test to fit existing code.
