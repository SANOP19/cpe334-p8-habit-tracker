# Feature Contract (Responsibility) — CC-05 Hardening, Usability and Regression

| Version | Date | Author | Reviewer | Change |
|---|---|---|---|---|
| 1.0 | 2026-11-29 | Nara Kosiyaporn | Nitithorn Ketkaew | Contract written before implementation (D2-PR-2, Issue #110) |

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
TD-3 is closed by F-06 BR-15 (only ACTIVE goals accept corrections). The others are open:

| Debt | Description | Decision (to be recorded in `docs/sprints/sprint-3/remaining-work.md`) |
|---|---|---|
| TD-1 | The window value 6 is duplicated (server POST and PATCH, client) | Fix: one shared constant per side, or document the limitation |
| TD-2 | Revisions are returned without paging | Fix with a limit, or document the limitation (at most one revision per correction inside a 7-day window) |
| TD-4 | The layout E2E can fail only on the Linux CI fonts | Fix the tolerance, or document the limitation |
| TD-5 | The deploy smoke test skips sign-in | Fix, or document the limitation |
| TD-6 | The UAT cases do not cover corrections | Add UAT cases for corrections, goal changes, history and summaries before the partner re-test |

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
| TEST-64 | AC-64 | API | A table of every route of the final server with its method, role rule and an id of another participant's record | Call each route with no cookie, as the wrong role and as another participant | 401, 403 and 404 respectively for every route; nothing changed; a route missing from the table fails the test |
| TEST-65 | AC-65 | API | One request that triggers each code listed in AC-65 | Send the requests | The body has `error.code`, `error.message` and no stack, SQL text or file path; status matches the SDS §5.3 table |
| TEST-66 | AC-66 | E2E (Playwright, 375 px and 1280 px) | Participant with a goal, entries, a paused goal, a reminder and one history | Open Goals (history and reminders open), Summary | `scrollWidth` ≤ viewport width; no element's right edge beyond its card; loading / empty / error states reachable on each new screen |
| TEST-04 | AC-04, AC-64 | API | — | Every route added since Sprint 1 is in the list in `auth.test.ts` | 401 without a session (grows in every feature PR) |
| TEST-29 | AC-29, AC-65 | API | — | Extended by TEST-65 | As Sprint 1, plus the new codes |
| TEST-RC | AC-67 | Release | Final candidate commit | Run server, client and E2E suites, both `tsc`, client build and `npm run test:restart`; clean clone following the README | 0 failed, 0 skipped; restart check VERIFIED; clean clone runs from the README only |

**Expected RED:** TEST-64 and TEST-65 are written against the final route table and error list; before the Sprint 2–3 features exist they fail on the missing routes (assertions on status codes), and they are completed when F-09 is merged. TEST-66 fails if a new screen overflows. CC-05 work itself starts after F-09; its RED is recorded in `docs/evidence/CC-05/`.

---

## 7. Definition of Done
- Contract merged before any CC-05 test or code commit; then `test(red)` → `fix`/`feat` → `docs` commits, not squashed.
- AC-64..AC-66 tests pass on the release candidate; AC-67 is recorded on the final tag with commit, counts and versions.
- Every debt item in §1.3 has a decision, a fix or a documented limitation in `docs/sprints/sprint-3/remaining-work.md`.
- No existing test is changed, skipped or deleted to make a hardening change pass.
- Evidence in `docs/evidence/CC-05/`; traceability rows for NFR-01, NFR-04..NFR-07 and AC-64..AC-67 updated with the tested commit; AI use recorded.
- Reviewer re-runs the suites, tries one unauthorized request per new route group and reads the clean-clone record.
