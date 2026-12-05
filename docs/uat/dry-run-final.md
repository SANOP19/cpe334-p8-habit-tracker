# HabitPulse final UAT — Product Team dry run (preparation, NOT the independent UAT)

| Version | Date | Author | Reviewer | Change |
|---|---|---|---|---|
| 1.0 | 2026-12-05 | Nitithorn Ketkaew | Nara Kosiyaporn | Dry run of UAT-01..UAT-16 before the hand-over (plan step S1.4, Issue #134) |

Team YaWan's own run of `uat-cases-final.md` on the live site before the hand-over, to check that every step and expected result is right. It is a self-check by the product team and is never reported as independent UAT; the independent UAT is done by the partner team (CPMS). **A** = Nitithorn Ketkaew.

- Release: tag `v0.5.0-rc1` (`5cddcab`), Cloud Run revision `sf4618437-00016-zzs`, bundle `index-BwFcV554.js`, https://sf4618437-4d7hbszvwq-as.a.run.app — `/api/ready` 200 before each session (3 Dec 18:38, 5 Dec 21:36 ICT).
- Cases: `docs/uat/uat-cases-final.md` v1.0 (commit `fa7fcbb`, written before the run). Tag `YW-FDRY`. T = 2026-12-03 for all cases except UAT-13 (T = 2026-12-05, because the case needs day 5 of the month or later).
- Method: A signed in to each account in the browser of the Claude desktop app; Claude Code then followed the case steps in that session. UI steps used the real page controls (input events and button clicks in the signed-in page); Console steps were sent as the same `fetch` from the page. No password was typed or seen by the AI. UAT-05 #6–7 was done by A in a second browser window (screenshot kept by A).
- Times are Asia/Bangkok. Ids (goal, entry, reminder) are the ones of this run.

| Case | Step | Time (ICT) | Account | Actual | Result |
|---|---|---|---|---|---|
| UAT-01 | 1–3 | 3 Dec 18:40 | MGR | Nav: Templates only; "Dr. Morgan Staff", "Program Manager". New card first, DRAFT, "Target range: 1 – 120 minutes", Publish; after Publish: PUBLISHED, button gone | PASS |
| UAT-03 | 1–4 | 18:40 | MGR | 10/10 and 10/5: "minValue must be strictly less than maxValue."; three spaces: "All template fields are required and must be valid numbers."; empty unit: form invalid, browser blocks; 0 cards added each time | PASS |
| UAT-03 | 5–6 | 18:41 | MGR | UAT03c (id 32) DRAFT, UAT03e (33) PUBLISHED, UAT03d (34) DRAFT; listed with status by `/api/templates` | PASS |
| UAT-08 | 1–2 | 18:41 | MGR | Published (id 38); second publish 409 `ALREADY_PUBLISHED` "Template is already published." | PASS |
| UAT-09 | 1 | 18:41 | MGR | Publish id 3000000000: 404 "Template not found." | PASS |
| UAT-16 | 1–3 | 18:40–18:42 | MGR | −10..0: form invalid, 0 cards; API 422 `INVALID_RANGE` "minValue must be 0 or more."; UAT16c card: at 375 px scrollWidth 375, badge right 347 < card right 363; at 1280 px scrollWidth 1265, badge 608 < card 624, title 546 | PASS |
| Set-up | — | 18:41 | MGR | Templates of UAT-02, 04, 05, 09, 10, 11, 12, 13, 14, 15, 16b created and published through the UI | done |
| UAT-06 | 1–2 | 18:43 | signed out | Two login requests 401. A's screenshots (kept by A): `participant@example.test` and `nobody-YW-FDRY@example.test` both show "Email or password is incorrect.", password field empty, still on Sign in | PASS |
| UAT-06 | 3 | 18:43 | P1 | Login 200, "Alex Student" (A signed in; see the 18:56 row for the upper-case sign-in) | PASS |
| UAT-06 | 4 | 18:43 | P1 | `/api/auth/me`: id 2, email, displayName, role only; no password or hash | PASS |
| UAT-01 | 4–5 | 18:43 | P1 | Header "Alex Student", "Participant"; nav Templates, Goals; card "Target range: 1 – 120 minutes", Set goal, no badge, no Publish | PASS |
| UAT-03 | 7 | 18:43 | P1 | UAT03e listed; UAT03c and UAT03d not listed | PASS |
| UAT-01 | 6–9 | 18:45–18:46 | P1 | "Goal saved."; card ACTIVE, 30 minutes, "Achieved 0 of 0 logged days", "No entries logged yet."; T 45 = 150% Achieved, 1 of 1; T−1 20 "UAT note" 66.6% not achieved, below T, 1 of 2 | PASS |
| UAT-02 | 1–10 | 18:45–18:46 | P1 | Goal id 23. 4 and 51: "Value must be between 5 and 50 pages."; 5 = 50%, 50 = 500%, T−6 10 = 100%, 2 of 3; T−7: form invalid, browser date message (Thai), no row; API `DATE_TOO_OLD` and `DATE_IN_FUTURE` 422 with the expected texts; exactly 3 entries | PASS |
| UAT-03 | 8–11 | 18:45 | P1 | 101 and 0: form invalid, 0 goals; 100 saved (goal 24); after a reload 5: "You already have an active goal for this activity.", one goal with target 100; draft D=34: 422 `TEMPLATE_NOT_PUBLISHED` | PASS |
| UAT-04 | 1–2 | 18:46 | P1 | Goal N=25 (template 36); T 6 glasses 75%; progress value 6, percent 75, achieved false, entriesCount 1 | PASS |
| UAT-05 | 1–4 | 18:46–18:48 | P1 | Goal 26; 6000 = 75%; second T entry: "An activity entry for this date already exists.", still 6000; after a reload still signed in, one row | PASS |
| UAT-07 | 1–4 | 18:45 | P1 | abc, 999999, 3000000000: 404 "Goal not found."; unknown path 404; malformed JSON 422 "Malformed JSON payload in request body"; only `error.code` and `error.message` | PASS |
| UAT-09 | 2–8 | 18:45–18:46 | P1 | Goal 27; 422 `TEMPLATE_NOT_PUBLISHED`; 404; 501 characters and 123: 422 with the expected details; 200 000: 413 `PAYLOAD_TOO_LARGE`; 0 entries before the 500-character note, then 201, one entry, note length 500 | PASS |
| UAT-10 | 1–6 | 18:46 | P1 | Goal 28, entry 48. Save correction disabled without a reason; "Entry updated.", 10 pages Edited 100% Achieved; history line "2026-12-03 18:46 · 5 → 10 pages · note: "" → "typo fixed" · Typed 5 instead of 10"; 51 refused, row keeps 10; `NO_CHANGE` 422 | PASS |
| UAT-10 | 7–8 | 18:48 | P1, two tabs | Tab A 12 pages 120%; tab B with 15: "This entry was changed elsewhere. Reload it and try again.", row shows 12 and 120%, stored 12; then 10 "Entry updated."; 3 revisions 12→10, 10→12, 5→10 | PASS |
| UAT-10 | 9–10 | 18:46–18:48 | P1 | `ENTRY_LOCKED` 422 on goal 2 entry 6 (still value 5, version 0); no Edit on that row; after a reload T 5 50%, T−1 10 Edited 100% Achieved | PASS |
| UAT-11 | 1–12 | 18:47 | P1 | Goal N=29, second goal M=34. All texts, badges, 409 codes and the 2 entries with version 0 as expected. `window.confirm` was replaced by a recorder: message "Archive this goal? It cannot be resumed.", answered false, then true. The real dialog was not seen | PASS (dialog by recorder) |
| UAT-12 | 1–5 | 18:46 | P1 | Goal 30. Streak 0/0, then 1/3, then 2/3, then 0/3 after target 15 (T 80%, older days keep target 10); API streak current 0, longest 3, asOf 2026-12-03, 6 days | PASS |
| UAT-14 | 1–9 | 18:47–18:48 | P1 | Goal 31. Add disabled until time and day; 07:30 above 20:00; schedule in time order without a reload; duplicate time refused, inputs kept; 06:15 Fri not in the schedule; 4th refused; 24:00 422 field `time`; delete 20:00; paused: no row after a reload; resumed: 07:30 back after a reload | PASS |
| UAT-15 | 1 | 18:46–18:47 | P1 | N=32, E=45, R=6; T 10 100% Achieved; 07:30 in Today's schedule | PASS |
| UAT-16 | 4 | 18:46 | P1 | Goal 33; 9.99999999999 of 10 = 99.9%, not achieved, "Achieved 0 of 1 logged days" | PASS |
| Observation | UAT-10 #5 | 18:46 | P1 | After Cancel, the last correction error stays on the row until the next edit. The expected result does not forbid it. Not counted as a failure; for triage | note |
| UAT-04 | 3–6 | 18:49 | P2 | "Blake Student"; Goals shows no UAT04 card ("No goals yet."); goal 25, its entries and progress: 404 "Goal not found."; POST entry 404 same text; POST template 403 `FORBIDDEN` "You do not have permission to do this." | PASS |
| UAT-15 | 2–3 | 18:49 | P2 | Nine requests (N=32, E=45, R=6): nine times 404 "Goal not found."; week summary and today's reminders: 200, no UAT15 (P2 has no goals, both lists empty) | PASS |
| UAT-04 | 7–8 | 18:50 | MGR | Nav: Templates only; `/api/goals`, goal 25 and its progress: 403 `FORBIDDEN` "You do not have permission to do this."; POST goal on template 36 (UAT04): 403. No UAT04x template exists after P2's attempt | PASS |
| UAT-15 | 4 | 18:50 | MGR | Nine requests, week summary and today's reminders: all 403 `FORBIDDEN`, same message | PASS |
| UAT-03 | 12 (first part) | 18:50 | MGR | UAT03c published (DRAFT to PUBLISHED, Publish button gone) | done |
| UAT-04 | 9 | 18:51 | signed out | `/api/goals` 401 `UNAUTHENTICATED` "Please sign in." | PASS |
| UAT-15 | 5 | 18:51 | signed out | Nine requests, week summary and today's reminders: all 401 `UNAUTHENTICATED` "Please sign in." | PASS |
| UAT-05 | 5 | 18:51 | signed out | Sign-in page shown; `/api/auth/me` 401 `UNAUTHENTICATED`. Checked after the MGR sign-out, not directly after P1's | PASS |
| UAT-05 | 6–7 | about 18:55 (A's screenshot, no clock in it) | P1, Chrome window outside the app pane, operated by A | T 6000 steps 75%; after T−2 (2026-12-01) 8000: "Entry saved.", row 100% Achieved below T, "Achieved 1 of 2 logged days" | PASS |
| UAT-05 | 8 | 18:56 | P1, app pane | Same two rows and the same summary | PASS |
| UAT-06 | 3 | 18:56 | P1 | Login 200, "Alex Student"; `/api/auth/me` e-mail in lower case. A was asked to type `PARTICIPANT@EXAMPLE.TEST` for this sign-in and reported it done; the typing itself is not in the evidence | PASS (typing reported by A) |
| UAT-04 | 10 | 18:56 | P1 | One entry (T, 6, version 0); progress same as #2 | PASS |
| UAT-15 | 6 | 18:56 | P1 | ACTIVE, 10 pages, T 10 100% Achieved, not Edited, 0 revisions, one reminder 07:30 (id 6) | PASS |
| UAT-03 | 12 | 18:56 | P1 | Target 0 on UAT03c: browser accepts; "Daily target must be greater than 0 and between 0 and 10 km."; 0 goals created | PASS |
| UAT-13 | before | 5 Dec 21:36–21:38 | P1 | Live came back after the Cloud SQL stop (see "Database stop" below): `/api/ready` 200, bundle `index-BwFcV554.js`. P1 data of 3 Dec unchanged (34 goals; entries, versions, 3 revisions of entry 48, reminder 07:30; goal 2 entry 6 value 5 version 0) | check |
| UAT-13 | 1 | 21:38–21:39 | P1 | T = 2026-12-05 (Saturday). Goal 35, target 10; T−4 10, T−3 5, T−1 20, T 10 (no T−2). After a reload: Week selected, label 2026-11-30 – 2026-12-06, row "achieved 3 of 5 days · 60% · 45 pages" (ACTIVE) | PASS |
| UAT-13 | 2–3 | 21:39 | P1 | Previous: 2026-11-23 – 2026-11-29, no UAT13 row. Next twice: 2026-12-07 – 2026-12-13, "achieved 0 of 0 days · — · 0 pages" | PASS |
| UAT-13 | 4 | 21:39 | P1 | Month: "December 2026", row 3 of 5, 60%, 45 pages. "Overall: 11 of 123 active days achieved (8.9%)"; sum of the 35 rows on screen = 11 achieved of 123 days, 11 ÷ 123 = 8.94 → 8.9 | PASS |
| UAT-13 | 5 | 21:39 | P1 | Edit T−3 to 10, reason "typo": "Entry updated."; after a reload, Month: "achieved 4 of 5 days · 80% · 50 pages"; Overall 12 of 123 (9.7%) | PASS |
| UAT-13 | 6 | 21:39 | P1 | `/api/summaries?period=day`: 422 `VALIDATION_ERROR` "Choose a valid period.", detail `period` "Must be week or month" | PASS |

## Database stop on 5 Dec (between the two sessions)

On 5 Dec 2026 from at least 15:55 ICT the live site answered 503; later `/api/health` was 200 but `/api/ready` 503. Read-only checks by Nara Kosiyaporn: the Cloud Run service was Ready with 100% traffic on `sf4618437-00016-zzs` (no new revision), and the Cloud SQL instance `sf4618437-pg` (label `managed-by: cpe334-portal`) was `STOPPED` with activation policy `NEVER`; the app log showed "Cloud SQL connection failed … Error 409: The instance or operation is not in an appropriate state". The team did not deploy or change anything. By 21:36 `/api/ready` was 200 again; the data of 3 Dec was checked unchanged before UAT-13 was run.

## Result

- UAT-01 to UAT-16: every step was run and matched the expected result. **No step or expected result in the case text needed a correction.**
- Limits: UAT-11 #9 replaced `window.confirm` with a recorder (message checked, Cancel then OK); the real dialog was not seen. UAT-06 #3 (upper-case e-mail) was typed by A and is not visible in the evidence. UAT-05 #5 was checked after the MGR sign-out, not directly after P1's.
- Observation (minor, UI only, not a failure): after **Cancel** on an entry correction, the last error stays on the row until the next **Edit** or a reload, because Cancel in `client/src/components/GoalsPage.tsx` closes the form but does not clear the row message. Data is not affected and no requirement or case forbids it. Decision: not fixed in this release, because a client change would require a partner re-test of the correction journey on `v1.0.0`; it is listed as a known minor limitation.
