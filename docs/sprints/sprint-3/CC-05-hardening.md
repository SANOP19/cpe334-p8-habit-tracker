# Feature Contract (Responsibility) — CC-05 Hardening, Usability and Regression

| Version | Date | Author | Reviewer | Change |
|---|---|---|---|---|
| 1.0 | 2026-11-29 | Nara Kosiyaporn | Nitithorn Ketkaew | Contract written before implementation (D2-PR-2, Issue #110) |
| 1.1 | 2026-12-03 | Nitithorn Ketkaew | Nara Kosiyaporn | Before any CC-05 test (Issue #131): §1.3 decisions on TD-1, TD-2, TD-4, TD-5, TD-6; §6 TEST-64 names the public and test-only routes and where 403 / 404 apply, TEST-66 names the screens and their states; **Expected RED** replaced, because every route now exists: TEST-64 and TEST-65 pass on the first run and a local mutation check shows that TEST-64 can fail; §7 commit prefix and clean-clone members. AC-64..AC-67 unchanged |

CC-05 is a **cross-cutting responsibility, not a feature** (`docs/features.md` §2): it hardens, polishes and regression-tests the whole product in Sprint 3 and is re-checked on the final release. It has no screen and no endpoint of its own.

**Requirements:** NFR-01 · NFR-04 · NFR-05 · NFR-06 · NFR-07 · BR-05 · BR-07 · SRS assumption A-05 (desktop or mobile browser)
**Acceptance criteria:** AC-64..AC-67
**Depends on:** every earlier feature (F-01..F-09)
**Used by:** the final release candidate and the final delivery

---

## 1. Responsibility design

### 1.1 What CC-05 covers
1. **Access control sweep:** every route added since Sprint 1 answers 401 without a session, 403 for the wrong role and 404 for another owner's record (NFR-01, BR-05, BR-07).
2. **Error handling sweep:** every error code added since Sprint 1 uses the shared error body with no stack trace, SQL or internal identifier (NFR-05).
3. **Usability sweep:** the screens added in Sprints 2–3 show loading, empty and error states and fit a 375 px and a 1280 px screen without sideways scrolling (NFR-07, A-05).
4. **Final regression:** all suites on the final tag, the restart check, a clean-clone run and the partner re-test (NFR-04, NFR-06).
5. **Debt:** the Lab 7 technical debt is settled — fixed, or kept as a documented limitation with a decision (§1.3).

### 1.2 Acceptance criteria, verification and status at Deliverable 2
| AC | Target | Verification | Status at D2 |
|---|---|---|---|
| **AC-64** | NFR-01, BR-05, BR-07: every endpoint answers 401 without a session, 403 for the wrong role and 404 for another owner's record | The TEST-04 list (grows in every PR) plus a new matrix test **TEST-64** over all routes | TEST-04 part executed in each PR; TEST-64 planned |
| **AC-65** | NFR-05: every error code added since Sprint 1 (`ENTRY_LOCKED`, `STALE_ENTRY`, `NO_CHANGE`, `GOAL_NOT_ACTIVE`, `GOAL_ARCHIVED`, `INVALID_STATUS_CHANGE`, `REMINDER_LIMIT`, `DUPLICATE_REMINDER`) has the shared body, no stack or SQL | TEST-29 extended (**TEST-65**) | planned |
| **AC-66** | NFR-07, A-05: new screens (goal controls, Goal history, Summary, Reminders, Today's schedule) show loading / empty / error and fit 375 px and 1280 px without sideways scroll | Component tests from F-06..F-09 plus a layout E2E **TEST-66** | component part executed with each feature; TEST-66 planned |
| **AC-67** | NFR-04, NFR-06, whole product: final regression, restart check, clean clone, partner re-test | Full suites on the final tag; `npm run test:restart`; clean clone by the member who did not change the README; partner UAT re-test record | planned (final release) |

### 1.3 Lab 7 debt to settle
TD-3 is closed by F-06 BR-15 (only ACTIVE goals accept corrections). Decisions on the others (v1.1). Each decision belongs to the owner named in the row; Nara Kosiyaporn confirms the TD-2 and TD-5 decisions in the review of the PR for Issue #131:

| Debt | Description | Owner | Decision, impact and next action (v1.1; status in `docs/sprints/sprint-3/remaining-work.md`) |
|---|---|---|---|
| TD-1 | The window value 6 is duplicated (server POST and PATCH, client) | Nitithorn Ketkaew | **Documented, not fixed.** Impact: a change of the window must be made in every place; behaviour is correct today and the boundary is tested (TEST-19b, TEST-35a, TEST-35b). Next action: one shared constant per side when the window rule changes |
| TD-2 | Revisions are returned without paging | Nara Kosiyaporn | **Documented, not fixed.** Impact: an entry can be corrected only inside its 7-day window, but the number of corrections in that window is not limited, so one entry with very many corrections gives a long answer. Next action: add a limit or paging if such entries appear |
| TD-4 | The layout E2E can fail only on the Linux CI fonts | Nitithorn Ketkaew | **Mitigated by a process step, as promised in Lab 7.** Impact: a layout defect can show only after a push; CI runs every E2E on Linux, so it cannot reach a merge unseen. Action: run the layout specs (TEST-66 included) in a Linux Playwright image before the TEST-66 PR (Issue #133) is pushed, and record the run in `docs/evidence/CC-05/`. The font dependence itself stays as a documented limitation |
| TD-5 | The deploy smoke test skips sign-in | Nara Kosiyaporn | **Documented, not fixed.** Impact: the pipeline checks `/api/health`, `/api/ready` and the page, not sign-in (the optional login step expects a bearer token, the app uses a cookie). Sign-in is covered by the CI tests and by the manual post-deployment checks of each release. Next action: change the step to the session cookie and give it a test account from the secret store |
| TD-6 | The UAT cases do not cover corrections | Nitithorn Ketkaew | **Fix:** UAT-10..UAT-16 for corrections, goal changes, history, summaries, reminders, access and the Lab 6 findings (Issue #134), before the partner re-test |

---

## 2. API specification
None. CC-05 adds no endpoint.

## 3. Data & Schema
None. CC-05 changes no table. A fix for a debt item that needs a schema change would be recorded as an approved change in `docs/traceability.md` §6 first.

## 4. UI specification
No new screen. AC-66 is checked on the screens added by F-06..F-09.

---

## 5. Acceptance criteria
See §1.2 (AC-64..AC-67).

---

## 6. Software Test Specification
| Test | AC | Level | Precondition / input | Action | Expected result |
|---|---|---|---|---|---|
| TEST-64 | AC-64 | API | A table of the 22 API endpoints of the final server (method, path, role rule, id of another participant's record). Public: `POST /api/auth/login`, `GET /api/health`, `GET /api/ready`. Test-only, not in the product: `GET /api/test/unexpected-error` (exists only when `NODE_ENV` is `test`) | Call each of the 21 protected endpoints with no cookie; as the wrong role where the endpoint has a role rule (not `/me`, `/logout`, `GET /api/templates`); with another participant's goal, entry or reminder id where the path takes one, and publish with another manager's template | 401, 403 and 404 respectively; nothing changed in the database; a registered route that is neither in the table nor in the named public / test-only list fails the test |
| TEST-65 | AC-65 | API | One request that triggers each code listed in AC-65 | Send the requests | The body has `error.code`, `error.message` and no stack, SQL text or file path; status matches the SDS §5.3 table |
| TEST-66 | AC-66 | E2E (Playwright, 375 px and 1280 px) | Participant with a goal, entries, a paused goal, a reminder and one history | Open the Goals page: **goal controls** (Change target form open, Pause / Resume / Archive), **Goal history** panel open, **Summary** card, **Reminders** section, **Today's schedule** section. For the states, delay, empty or fail the answer by request interception | `scrollWidth` ≤ viewport width; no element's right edge beyond its card or section. States as written in §4 of each contract: Goal history (F-07), Summary (F-08) and Today's schedule (F-09) loading / empty / error; Reminders (F-09) loading / error; goal controls (F-06) saving / server message |
| TEST-04 | AC-04, AC-64 | API | — | Every route added since Sprint 1 is in the list in `auth.test.ts` | 401 without a session (grows in every feature PR) |
| TEST-29 | AC-29, AC-65 | API | — | Extended by TEST-65 | As Sprint 1, plus the new codes |
| TEST-RC | AC-67 | Release | Final candidate commit | Run server, client and E2E suites, both `tsc`, client build and `npm run test:restart`; clean clone following the README | 0 failed, 0 skipped; restart check VERIFIED; clean clone runs from the README only |

**Expected first run (v1.1, replaces "Expected RED"):** all Sprint 2 and Sprint 3 routes were merged before this work, so TEST-64 and TEST-65 check behaviour that already exists and are expected to **pass on the first run**. They are committed as `test(cc-05):`, not as `test(red):`, and no RED run is claimed. If one of them fails, it has found a defect: the failing test is committed as `test(red):` with its run output, then the fix.

**Mutation check (v1.1):** to show that TEST-64 can fail, remove `requireRole("PARTICIPANT")` from the router guard in `server/src/routes/summaries.ts` locally, run TEST-64 (expected: the `GET /api/summaries` wrong-role case fails because the manager no longer gets 403), restore the line, run again (pass) and check that `git diff` is empty. The change is never committed; the output is kept in `docs/evidence/CC-05/mutation-check.txt`.

**TEST-66** fails if a new screen overflows. That is a defect: `test(red):` with the run output, then `fix:` and the GREEN run.

---

## 7. Definition of Done
- Contract merged before any CC-05 test or code commit; then `test(cc-05)` → `docs` commits, or `test(red)` → `fix` → `docs` when a test finds a defect (v1.1); not squashed.
- AC-64..AC-66 tests pass on the release candidate; AC-67 is recorded on the final tag with commit, counts and versions. (v1.1) Clean clone: Nitithorn Ketkaew runs the primary one, because Nara Kosiyaporn writes the final README (Issue #137); Nara runs a second one.
- Every debt item in §1.3 has a decision, a fix or a documented limitation in `docs/sprints/sprint-3/remaining-work.md`.
- No existing test is changed, skipped or deleted to make a hardening change pass.
- Evidence in `docs/evidence/CC-05/`; traceability rows for NFR-01, NFR-04..NFR-07 and AC-64..AC-67 updated with the tested commit; AI use recorded.
- Reviewer re-runs the suites, tries one unauthorized request per new route group and reads the clean-clone record.
