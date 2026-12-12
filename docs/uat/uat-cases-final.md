# HabitPulse — Final UAT cases (Final Delivery)

| Version | Date | Author | Reviewer | Change |
|---|---|---|---|---|
| 1.0 | 2026-12-03 | Nitithorn Ketkaew | Nara Kosiyaporn | UAT-01..UAT-09 reused from Lab 6 and UAT-10..UAT-16 added for the Sprint 2, Sprint 3 and Lab 7 features (Issue #134, closes debt TD-6) |
| 1.1 | 2026-12-12 | Nitithorn Ketkaew | Nara Kosiyaporn | §3 and §4 filled in with the partner team's run `CP-F1` on `v0.5.0-rc1` (10/10 required cases PASS, accepted); §4.1 Product Team notes (Issue #135) |
| 1.2 | 2026-12-12 | Nitithorn Ketkaew | Nara Kosiyaporn | §3.1 and §4: the partner team's run `CP-F2` on the final release `v1.0.0` (UAT-01, UAT-11, UAT-15 PASS, accepted); §4.1 corrected (time and method of `CP-F1`, screenshots received); §4.2 notes on `CP-F2` (Issue #135) |

Product Team: YaWan (team 31, section 131) — Nitithorn Ketkaew, Nara Kosiyaporn · Theme 8 Habit and Activity Tracking. The independent testers are the partner team (CPMS). Handoff: `handoff-final.md`.

## 0. Release, scope and shared rules

| Item | Value |
|---|---|
| URL | https://sf4618437-4d7hbszvwq-as.a.run.app |
| Release under test | tag `v0.5.0-rc1`, commit `5cddcab0a1cad3701b2f4db11d70e36b8ea662c1`, Cloud Run revision `sf4618437-00016-zzs` (run `CP-F1`) |
| Final release, re-test | tag `v1.0.0`, commit `4832c5186fb51d31acc41c52a282f987c1063805`, Cloud Run revision `sf4618437-00017-ckq` (run `CP-F2`: UAT-01, UAT-11, UAT-15). Product code unchanged since `v0.5.0-rc1` |
| Scope | F-01 sign-in · F-02 templates · F-03 goals · F-04 daily logging and entry correction · F-05 progress and privacy · F-06 goal changes, pause and archive · F-07 history and streak · F-08 summaries · F-09 reminders |
| Out of scope | Sending real notifications (reminders are shown in the app only, BR-12), deleting templates, goals or entries, editing templates, sign-up, password reset |
| Required first (10 cases) | UAT-10, UAT-11, UAT-12, UAT-13, UAT-14, UAT-15, then UAT-01, UAT-02, UAT-04, UAT-05 |
| If time allows | UAT-03, UAT-06, UAT-07, UAT-08, UAT-09, UAT-16 |
| Accounts | **MGR** `manager@example.test` (Program Manager "Dr. Morgan Staff") · **P1** `participant@example.test` (Participant "Alex Student") · **P2** `participant2@example.test` (Participant "Blake Student"). Passwords are sent privately, never in this document |

Shared rules for every case:
- `<tag>` = your team initials + run number, e.g. `XY-R1`. Every case creates its own template named `UAT<nn>-<tag>`, so the cases are independent and can run in any order. A rerun uses a new tag. Templates, goals and entries cannot be deleted; tagged test data may stay.
- **T** = today's date in Asia/Bangkok (YYYY-MM-DD). Entries are allowed for T back to T−6. Do not run date steps between 23:45 and 00:15 Bangkok time, and finish a case on the day you start it.
- Progress of an entry = value ÷ the daily target **of that day** × 100, truncated (not rounded) to one decimal, not capped; shown as a plain number (`150%`, `66.6%`, `50%`). The green "Achieved" badge appears when value ≥ target. The card shows "Achieved X of Y logged days". A target change counts from the day it is made; earlier days keep their target.
- Browser checks: some fields have browser-side limits (`required`, `min`, `max`). When a step says "the browser blocks the submit", the browser shows its own message in its own language (for example a Thai browser shows "โปรดกรอกฟิลด์นี้") and nothing is sent to the server.
- The lists are two-column grids; "first card" means the top-left card. Newest cards come first. On **Goals**, archived goals are listed last, under "Archived goals".
- Navigation: the header shows the display name, the role and **Sign out**. Manager nav: **Templates**. Participant nav: **Templates**, **Goals**. Participants set goals on **Templates** (button **Set goal**); everything else is on **Goals**. After a page reload, open **Goals** again.
- P1 already has goals from earlier tests. Look only at the card, summary row or schedule row with your own template name.
- The **Summary** card and **Today's schedule** are loaded with the Goals page; after a change on a goal, reload the page before reading them (adding or deleting a reminder updates Today's schedule at once).
- API views: while signed in, open `<URL>/api/...` in a new tab of the same browser to see the JSON the app returns.
- Finding an id: `N` = `id` in `<URL>/api/goals` of the goal with your template name; entry id = `id` in `<URL>/api/goals/N/entries`; reminder id = `id` in `<URL>/api/goals/N/reminders`. Replace `N`, `E`, `R` in the Console lines with these numbers.
- Console helper (browser DevTools → Console, on the app tab, signed in as the user the step names; paste it again after a reload):
  ```js
  const bkk = (daysAgo) => new Date(Date.now() + 7*3600e3 - daysAgo*864e5).toISOString().slice(0,10);
  const call = (method, path, body) => fetch(path, {method, headers:{'Content-Type':'application/json'},
    body: body && JSON.stringify(body)}).then(async r => console.log(r.status, await r.json().catch(()=>null)));
  ```
  `bkk(0)` = T, `bkk(1)` = T−1, `bkk(7)` = T−7, `bkk(-1)` = T+1.
- Record each run with: case ID, tester (name, team), date/time, tested version, inputs used, the **observed** actual result, PASS / FAIL / BLOCKED (+ reason) — see §3.

**UAT-01..UAT-09 are the Lab 6 cases, copied without any change of a step or an expected result.** They still apply. What looks different since Lab 6: a goal card also has Change target, Pause, Archive, Goal history and Reminders; entry rows also have an **Edit** button (and **History** after a correction); the Goals page starts with the Summary card and Today's schedule.

## 1. Cases

### UAT-01 — Normal journey: template → goal → entries → progress
- **Category:** normal domain journey
- **Requirement / AC:** FR-01, FR-03..FR-09; AC-01, AC-03, AC-07, AC-10, AC-11, AC-12, AC-17, AC-24
- **Purpose:** both roles complete the main Sprint 1 flow and the progress numbers are calculated correctly.
- **Roles:** MGR, then P1
- **Preconditions:** signed out; no template named `UAT01-<tag>`.
- **Inputs:** template name `UAT01-<tag>`, unit `minutes`, minimum `1`, maximum `120`; daily target `30`; entry T = `45`; entry T−1 = `20` with note `UAT note`.

| # | Action | Expected result |
|---|---|---|
| 1 | Sign in as MGR | Header shows "Dr. Morgan Staff" and "Program Manager"; nav shows only **Templates**; page "Activity Templates" with the "Create activity template" form |
| 2 | Fill Template name, Unit, Minimum value, Maximum value with the inputs; click **Create template** | New card `UAT01-<tag>` first in the list (top-left) with badge DRAFT, "Target range: 1 – 120 minutes" and a **Publish** button |
| 3 | Click **Publish** on that card | Badge changes to PUBLISHED; the Publish button disappears |
| 4 | **Sign out**; sign in as P1 | Sign-in page, then header "Alex Student" and "Participant"; nav **Templates**, **Goals** |
| 5 | On **Templates**, find `UAT01-<tag>` | Card shows "Target range: 1 – 120 minutes" and **Set goal**; no create form, no status badge, no Publish button |
| 6 | Click **Set goal**, enter Daily target (minutes) `30`, click **Save goal** | "Goal saved." on that card |
| 7 | Open **Goals** | Card `UAT01-<tag>` with badge ACTIVE, "Daily target: 30 minutes", "Achieved 0 of 0 logged days", "No entries logged yet." |
| 8 | Leave Date = T (default), Amount `45`, click **Save entry** | "Entry saved."; row "T · 45 minutes · 150%" with the Achieved badge; "Achieved 1 of 1 logged days" |
| 9 | Set Date = T−1, Amount `20`, Note `UAT note`, click **Save entry** | Row "T−1 · 20 minutes · UAT note · 66.6%" without the Achieved badge; the list stays ordered newest date first (T row above T−1) without reloading; "Achieved 1 of 2 logged days" |

### UAT-02 — Entry rules and boundaries
- **Category:** business rule / boundary
- **Requirement / AC:** BR-01, BR-02, BR-03, NFR-09; AC-18, AC-19, AC-20
- **Purpose:** an entry value must be within the template range (bounds included) and the date must be from T−6 to T.
- **Roles:** MGR (setup), P1
- **Preconditions:** signed out; no template named `UAT02-<tag>`.
- **Inputs:** template `UAT02-<tag>`, unit `pages`, minimum `5`, maximum `50`; daily target `10`; values 4, 51, 5, 50, 10; dates T, T−1, T−6, T−7, T+1.

| # | Action | Expected result |
|---|---|---|
| 1 | MGR creates and publishes `UAT02-<tag>`; sign out; P1 sets a goal on it with target `10` | "Goal saved." |
| 2 | P1 **Goals**, card `UAT02-<tag>`: Date T, Amount `4`, **Save entry** | Error "Value must be between 5 and 50 pages."; no row added |
| 3 | Date T, Amount `51`, **Save entry** | Same error; no row added |
| 4 | Date T, Amount `5`, **Save entry** | Row "T · 5 pages · 50%" without Achieved |
| 5 | Date T−1, Amount `50`, **Save entry** | Row "T−1 · 50 pages · 500%" with Achieved |
| 6 | Date T−6, Amount `10`, **Save entry** | Row "T−6 · 10 pages · 100%" with Achieved; rows ordered T, T−1, T−6; "Achieved 2 of 3 logged days" |
| 7 | Type T−7 in Date, Amount `10`, **Save entry** | The browser blocks the submit and shows its own message that the date must be T−6 or later; no request is sent; no row added |
| 8 | Open `<URL>/api/goals` in a new tab and note the `id` of the goal whose template name is `UAT02-<tag>` (= N). In the Console: `call('POST','/api/goals/N/entries',{entryDate:bkk(7),value:10})` | `422` with `{"error":{"code":"DATE_TOO_OLD","message":"Activity can only be recorded for today and up to 6 days in the past."}}` |
| 9 | Console: `call('POST','/api/goals/N/entries',{entryDate:bkk(-1),value:10})` | `422` with code `DATE_IN_FUTURE`, message "Cannot record an activity for a future date." |
| 10 | Open `<URL>/api/goals/N/entries` | Exactly 3 entries: T (5), T−1 (50), T−6 (10) |

### UAT-03 — Template and goal rules
- **Category:** business rule / boundary
- **Requirement / AC:** FR-04, FR-05, FR-07, BR-06, BR-08, BR-09; AC-07, AC-08, AC-11, AC-13, AC-14, AC-15
- **Purpose:** invalid templates are rejected, drafts are invisible to participants, and a goal target must be positive, inside the range and unique per template.
- **Roles:** MGR, P1
- **Preconditions:** signed out; no templates named `UAT03a/b/c/d/e-<tag>`.
- **Inputs:** templates `UAT03a-<tag>` (km, 10–10), `UAT03b-<tag>` (unit three spaces / empty, 1–10), `UAT03c-<tag>` (km, 0–10), `UAT03d-<tag>` (km, 1–5, stays DRAFT), `UAT03e-<tag>` (km, 1–100); targets 101, 0, 100, 5, 2, 0.

| # | Action | Expected result |
|---|---|---|
| 1 | Sign in as MGR. Create `UAT03a-<tag>`, unit `km`, minimum `10`, maximum `10` | Message "minValue must be strictly less than maxValue."; no card added |
| 2 | Same with minimum `10`, maximum `5` | Same message; no card added |
| 3 | Create `UAT03b-<tag>` with Unit = three spaces, minimum `1`, maximum `10` | Message "All template fields are required and must be valid numbers."; no card added |
| 4 | Create `UAT03b-<tag>` with Unit empty | The browser blocks the submit and shows its own "fill out this field" message; no card added |
| 5 | Create `UAT03c-<tag>` (km, 0–10) and `UAT03e-<tag>` (km, 1–100); publish only `UAT03e-<tag>`. Create `UAT03d-<tag>` (km, 1–5) and leave it DRAFT | Three new cards: `UAT03e` PUBLISHED, `UAT03c` and `UAT03d` DRAFT |
| 6 | Open `<URL>/api/templates`; note the `id` of `UAT03d-<tag>` (= D) | JSON lists the manager's templates with their status |
| 7 | **Sign out**; sign in as P1; open **Templates** | `UAT03e-<tag>` is listed; `UAT03c-<tag>` and `UAT03d-<tag>` are **not** listed |
| 8 | **Set goal** on `UAT03e-<tag>`: target `101`, **Save goal**; then target `0`, **Save goal** | The browser blocks both and shows its own range message (at most 100 / at least 1); no goal created |
| 9 | Target `100`, **Save goal** | "Goal saved." (the upper bound is accepted) |
| 10 | Reload the page (F5), open **Templates**, **Set goal** on `UAT03e-<tag>`, target `5`, **Save goal** | Error "You already have an active goal for this activity."; **Goals** still shows one `UAT03e-<tag>` goal with target 100 |
| 11 | Console (as P1): `call('POST','/api/goals',{templateId:D, dailyTarget:2})` | `422` with code `TEMPLATE_NOT_PUBLISHED`, message "This activity is not available for goals." |
| 12 | **Sign out**; MGR publishes `UAT03c-<tag>` (0–10); **Sign out**; P1 opens **Templates**, **Set goal** on `UAT03c-<tag>`, target `0`, **Save goal** | The browser accepts 0 (minimum is 0); the server answers "Daily target must be greater than 0 and between 0 and 10 km."; no goal created |

### UAT-04 — Ownership and role restrictions
- **Category:** forbidden role / ownership
- **Requirement / AC:** NFR-01, BR-05, BR-06, BR-07; AC-04, AC-09, AC-16, AC-23, AC-25, AC-26, AC-32
- **Purpose:** a participant cannot see or change another participant's records, a participant cannot manage templates, the Program Manager cannot see participants' goals, entries or progress, and a signed-out user gets nothing.
- **Roles:** MGR, P1, P2, anonymous
- **Preconditions:** signed out; no template named `UAT04-<tag>`.
- **Inputs:** template `UAT04-<tag>` (unit `glasses`, 1–20); P1 target `8`; P1 entry T = `6`; P2 attempt value `20` for T−1.

| # | Action | Expected result |
|---|---|---|
| 1 | MGR creates and publishes `UAT04-<tag>`; sign out; P1 sets a goal on it with target `8` and logs T = `6` on **Goals** | Row "T · 6 glasses · 75%" without Achieved |
| 2 | P1 opens `<URL>/api/goals`, notes the `id` of the goal whose template name is `UAT04-<tag>` (= N), then opens `<URL>/api/goals/N/progress` | `progress.days[0]` has value 6, percent 75, achieved false; `entriesCount` 1 |
| 3 | **Sign out**; sign in as P2; open **Goals** | No `UAT04-<tag>` card |
| 4 | P2 opens `<URL>/api/goals/N`, `<URL>/api/goals/N/entries`, `<URL>/api/goals/N/progress` | Each returns `{"error":{"code":"NOT_FOUND","message":"Goal not found."}}`; no data of P1 is shown |
| 5 | P2 Console: `call('POST','/api/goals/N/entries',{entryDate:bkk(1),value:20})` | `404` with message "Goal not found." |
| 6 | P2 Console: `call('POST','/api/templates',{name:'UAT04x-<tag>',unit:'u',minValue:1,maxValue:2})` | `403` with `{"error":{"code":"FORBIDDEN","message":"You do not have permission to do this."}}` |
| 7 | **Sign out**; sign in as MGR. Check the nav, then open `<URL>/api/goals`, `<URL>/api/goals/N`, `<URL>/api/goals/N/progress` | The nav has no **Goals**; each URL returns `403` `{"error":{"code":"FORBIDDEN","message":"You do not have permission to do this."}}` |
| 8 | MGR Console: `call('POST','/api/goals',{templateId:<id of UAT04-<tag>>, dailyTarget:5})` (the id is in `<URL>/api/templates`) | `403` with code `FORBIDDEN` |
| 9 | **Sign out**; in the same tab open `<URL>/api/goals` | `401` with `{"error":{"code":"UNAUTHENTICATED","message":"Please sign in."}}` |
| 10 | Sign in as P1; open `<URL>/api/goals/N/entries` and `<URL>/api/goals/N/progress` | Still exactly one entry (T, 6) and the same progress as step 2 — nothing was changed by P2 or MGR |

### UAT-05 — Duplicate entry, sign-out and persistence
- **Category:** state / history / persistence
- **Requirement / AC:** FR-02, FR-03, FR-08, BR-04, NFR-03, NFR-04; AC-05, AC-17, AC-21 (+ AC-27 journey)
- **Purpose:** one entry per goal per day, sign-out ends the session, and saved data is the same in another browser session.
- **Roles:** MGR (setup), P1 · needs a second browser or a private window
- **Preconditions:** signed out; no template named `UAT05-<tag>`.
- **Inputs:** template `UAT05-<tag>` (unit `steps`, 100–20000); target `8000`; entry T = `6000`; second T entry `9000`; entry T−2 = `8000`.

| # | Action | Expected result |
|---|---|---|
| 1 | MGR creates and publishes `UAT05-<tag>`; sign out; P1 sets a goal on it with target `8000` | "Goal saved." |
| 2 | P1 **Goals**: Date T, Amount `6000`, **Save entry** | Row "T · 6000 steps · 75%" |
| 3 | Date T again, Amount `9000`, **Save entry** | Error "An activity entry for this date already exists."; still one T row with 6000 |
| 4 | Reload the page (F5) and open **Goals** | Still signed in; the same single row |
| 5 | Click **Sign out**; in the same tab open `<URL>/api/auth/me` | The sign-in page is shown; `/api/auth/me` returns `401` `UNAUTHENTICATED` |
| 6 | In the second browser (or private window) sign in as P1 and open **Goals** | `UAT05-<tag>` shows "T · 6000 steps · 75%" |
| 7 | There: Date T−2, Amount `8000`, **Save entry** | Row "T−2 · 8000 steps · 100%" with Achieved, listed below the T row; "Achieved 1 of 2 logged days" |
| 8 | Back in the first browser sign in as P1 and open **Goals** | The same two rows and the same summary as step 7 |

### UAT-06 — Sign-in rules
- **Category:** supporting (F-01)
- **Requirement / AC:** FR-01, FR-02, NFR-03; AC-01, AC-02, AC-03
- **Purpose:** wrong credentials give one generic message, and a valid sign-in identifies the user without exposing secrets.
- **Roles:** P1
- **Preconditions:** signed out.
- **Inputs:** `participant@example.test` + a wrong password; `nobody-<tag>@example.test` + any password; `PARTICIPANT@EXAMPLE.TEST` + the correct password.

| # | Action | Expected result |
|---|---|---|
| 1 | Sign in with `participant@example.test` and a wrong password | "Email or password is incorrect."; the password field is cleared; still on Sign in |
| 2 | Sign in with `nobody-<tag>@example.test` and any password | Exactly the same message |
| 3 | Sign in with `PARTICIPANT@EXAMPLE.TEST` (upper case) and the correct password | Signed in as "Alex Student" |
| 4 | Open `<URL>/api/auth/me` | `{"user":{"id":…,"email":"participant@example.test","displayName":"Alex Student","role":"PARTICIPANT"}}` — no password or hash |

### UAT-07 — Uniform, safe errors
- **Category:** supporting (cross-cutting)
- **Requirement / AC:** NFR-05; AC-29
- **Purpose:** every error uses one JSON shape and never shows a stack trace, SQL or a file path.
- **Roles:** P1
- **Preconditions:** signed in as P1.
- **Inputs:** ids `abc`, `999999`, `3000000000`; a malformed JSON body.

| # | Action | Expected result |
|---|---|---|
| 1 | Open `<URL>/api/goals/abc` | `404` `{"error":{"code":"NOT_FOUND","message":"Goal not found."}}` |
| 2 | Open `<URL>/api/goals/999999` and `<URL>/api/goals/3000000000` | The same 404 for both |
| 3 | Open `<URL>/api/does-not-exist` | `404` `{"error":{"code":"NOT_FOUND","message":"The requested resource was not found"}}` |
| 4 | Console: `fetch('/api/goals',{method:'POST',headers:{'Content-Type':'application/json'},body:'{bad'}).then(async r=>console.log(r.status, await r.json()))` | `422` with code `VALIDATION_ERROR`, message "Malformed JSON payload in request body" |
| all | — | Every response is JSON with `error.code` and `error.message` only; no stack trace, SQL or file path |

### UAT-08 — Publishing a template twice
- **Category:** supporting (F-02)
- **Requirement / AC:** AC-31
- **Purpose:** an already published template cannot be published again.
- **Roles:** MGR
- **Preconditions:** signed out; no template named `UAT08-<tag>`.
- **Inputs:** template `UAT08-<tag>` (unit `u`, 1–10).

| # | Action | Expected result |
|---|---|---|
| 1 | Sign in as MGR; create and publish `UAT08-<tag>` | Badge PUBLISHED; no Publish button |
| 2 | Open `<URL>/api/templates`; note its `id` (= E). Console: `call('POST','/api/templates/E/publish')` | `409` with code `ALREADY_PUBLISHED`, message "Template is already published." |

### UAT-09 — Input robustness
- **Category:** supporting (covers the corrections made before UAT)
- **Requirement / AC:** AC-14, AC-29, D-10, F-04 §1–§2 (note), NFR-05
- **Purpose:** unusual or invalid input gets a clear 4xx answer and is never stored.
- **Roles:** MGR (setup), P1
- **Preconditions:** signed out; no template named `UAT09-<tag>`.
- **Inputs:** template `UAT09-<tag>` (unit `u`, 1–10); P1 target `5`; ids `3000000000`; notes of 501 characters, `123`, about 200 000 characters, 500 characters.

| # | Action | Expected result |
|---|---|---|
| 1 | MGR creates and publishes `UAT09-<tag>`; MGR Console: `call('POST','/api/templates/3000000000/publish')` | `404` with code `NOT_FOUND`, message "Template not found." |
| 2 | **Sign out**; P1 sets a goal on `UAT09-<tag>` with target `5`; open `<URL>/api/goals` and note its `id` (= N) | "Goal saved."; the goal is listed |
| 3 | P1 Console: `call('POST','/api/goals',{templateId:3000000000,dailyTarget:5})` | `422` with code `TEMPLATE_NOT_PUBLISHED` |
| 4 | P1 Console: `call('POST','/api/goals/3000000000/entries',{entryDate:bkk(0),value:5})` | `404` with message "Goal not found." |
| 5 | P1 Console: `call('POST','/api/goals/N/entries',{entryDate:bkk(0),value:5,note:'n'.repeat(501)})` | `422` `VALIDATION_ERROR` "Invalid entry data." with a detail `{"field":"note","message":"Must be at most 500 characters"}`; no entry |
| 6 | Same with `note:123` | `422` `VALIDATION_ERROR` with a detail `{"field":"note","message":"Must be text"}`; no entry |
| 7 | Same with `note:'x'.repeat(200000)` | `413` with code `PAYLOAD_TOO_LARGE`, message "The request is too large."; no entry |
| 8 | Same with `note:'n'.repeat(500)` | `201`; open `<URL>/api/goals/N/entries`: one entry for T with a 500-character note |

### UAT-10 — Entry correction, history and conflicts
- **Category:** business rule / state / concurrency
- **Requirement / AC:** FR-15, FR-16, BR-13; AC-34, AC-35, AC-36, AC-38, AC-39
- **Purpose:** an entry of the last 7 days can be corrected with a reason, every correction is kept in a history, older entries are locked, and a second window cannot overwrite a newer correction.
- **Roles:** MGR (setup), P1 · needs two tabs of the same browser
- **Preconditions:** signed out; no template named `UAT10-<tag>`. Step 9 uses an existing entry of P1: entry 6 of goal 2 (`UAT00-YW-DRY`, dated 2026-11-22), because a tester cannot create an entry older than T−6. The step changes nothing; goal 2 must be ACTIVE.
- **Inputs:** template `UAT10-<tag>` (unit `pages`, 1–50); target `10`; entries T = `5`, T−1 = `5`.

| # | Action | Expected result |
|---|---|---|
| 1 | MGR creates and publishes `UAT10-<tag>`; sign out; P1 sets a goal on it with target `10` and logs T = `5` and T−1 = `5` | Two rows with 50%; "Achieved 0 of 2 logged days"; each row has **Edit** and no **History** |
| 2 | Click **Edit** on the T−1 row; Corrected amount `10`, Corrected note `typo fixed`, Reason empty | **Save correction** is disabled |
| 3 | Reason for correction `Typed 5 instead of 10`; **Save correction** | "Entry updated."; row "T−1 · 10 pages · Edited · typo fixed · 100%" with Achieved; "Achieved 1 of 2 logged days"; a **History** button on the row |
| 4 | Click **History** on the T−1 row | One line: date and time in Bangkok time, `5 → 10 pages`, `note: "" → "typo fixed"`, `Typed 5 instead of 10` |
| 5 | **Edit** T−1 again: amount `51`, reason `too high`; **Save correction**; then **Cancel** | Error "Value must be between 1 and 50 pages."; the row keeps 10 pages |
| 6 | Find `N` and the id `E` of the T−1 entry. Console: `call('PATCH','/api/goals/N/entries/E',{value:10,reason:'same',version:1})` | `422` with code `NO_CHANGE`, message "Nothing to change." |
| 7 | Open **Goals** in a second tab (tab B). In tab A: **Edit** T−1, amount `12`, reason `tab A`, **Save correction**. Then in tab B, without reloading: **Edit** T−1, amount `15`, reason `tab B`, **Save correction** | Tab A: "Entry updated.", 12 pages, 120%. Tab B: "This entry was changed elsewhere. Reload it and try again."; the row now shows 12 pages and 120%; 15 is not stored |
| 8 | In tab B: **Edit** T−1, amount `10`, reason `after reload`, **Save correction**. Then open `<URL>/api/goals/N/entries/E/revisions` | "Entry updated.", 100%; exactly 3 revisions, newest first: 12 → 10, 10 → 12, 5 → 10 |
| 9 | Console: `call('PATCH','/api/goals/2/entries/6',{value:6,reason:'lock check',version:0})` | `422` with code `ENTRY_LOCKED`, message "Only entries from today and the past 6 days can be corrected." (on the card `UAT00-YW-DRY` the row 2026-11-22 has no **Edit**) |
| 10 | Reload the page and open **Goals** | `UAT10-<tag>`: T 5 pages 50%, T−1 10 pages Edited 100% Achieved |

### UAT-11 — Goal changes: target, pause, resume, archive
- **Category:** state / business rule
- **Requirement / AC:** FR-10, BR-08, BR-09, BR-10, BR-14, BR-15; AC-40..AC-45
- **Purpose:** a target change does not rewrite the past, a paused or archived goal takes no entries or corrections, and only allowed status changes work.
- **Roles:** MGR (setup), P1
- **Preconditions:** signed out; no template named `UAT11-<tag>`.
- **Inputs:** template `UAT11-<tag>` (unit `pages`, 1–50); target `10`; entries T = `10`, T−1 = `10`; new targets `10`, `60`, `20`; second goal target `5`.

| # | Action | Expected result |
|---|---|---|
| 1 | MGR creates and publishes `UAT11-<tag>`; sign out; P1 sets a goal on it with target `10` and logs T = `10` and T−1 = `10` | Both rows 100% with Achieved; "Achieved 2 of 2 logged days" |
| 2 | Click **Change target**; type `10` | **Save target** is disabled (same value) |
| 3 | Type `60`; **Save target** | Error "Daily target must be greater than 0 and between 1 and 50 pages."; the typed value stays; the card still says "Daily target: 10 pages" |
| 4 | Type `20`; **Save target** | "Target updated."; "Daily target: 20 pages"; T row 50% without Achieved; T−1 row still 100% with Achieved; "Achieved 1 of 2 logged days" |
| 5 | Click **Pause** | Badge PAUSED; "This goal is paused. Resume it to record activity."; no Log activity form, no **Edit** buttons; the entries are still shown |
| 6 | Find `N` and the id `E` of the T entry. Console: `call('POST','/api/goals/N/entries',{entryDate:bkk(2),value:10})` and `call('PATCH','/api/goals/N/entries/E',{value:11,reason:'x',version:0})` | Both `409` with code `GOAL_NOT_ACTIVE`, message "This goal is paused or archived. Resume it to record or correct activity." |
| 7 | Console: `call('PATCH','/api/goals/N/status',{status:'PAUSED'})` | `409` with code `INVALID_STATUS_CHANGE`, message "The goal is already paused." |
| 8 | **Templates**: **Set goal** on `UAT11-<tag>` with target `5`. **Goals**: on the paused card (target 20) click **Resume** | "Goal saved."; then the error "You already have an active goal for this activity." on the paused card, which stays PAUSED |
| 9 | On the new card (target 5) click **Archive**; first **Cancel** in the dialog, then **Archive** again and **OK** | Dialog "Archive this goal? It cannot be resumed."; Cancel changes nothing; after OK the card is under "Archived goals" with badge ARCHIVED, "This goal is archived." and no Change target, Pause, Resume, Archive or Log activity |
| 10 | Click **Resume** on the paused card | Badge ACTIVE; the Log activity form and the **Edit** buttons are back |
| 11 | Find the id `M` of the archived goal (target 5). Console: `call('PATCH','/api/goals/M/status',{status:'ACTIVE'})` and `call('PATCH','/api/goals/M',{dailyTarget:6})` | Both `409` with code `GOAL_ARCHIVED`, message "An archived goal cannot be changed." |
| 12 | Open `<URL>/api/goals/N/entries` | Exactly 2 entries: T (10) and T−1 (10), both with `version` 0 |

### UAT-12 — Goal history and streak
- **Category:** calculation / history
- **Requirement / AC:** FR-11, FR-12, BR-10, BR-11; AC-48, AC-49, AC-50
- **Purpose:** the history shows every goal change and logged day with the target of that day, and the streak is calculated correctly.
- **Roles:** MGR (setup), P1
- **Preconditions:** signed out; no template named `UAT12-<tag>`.
- **Inputs:** template `UAT12-<tag>` (unit `pages`, 1–50); target `10`; entries T−5 = `10`, T−4 = `10`, T−3 = `10`, T−2 = `4`, T−1 = `10`, later T = `12`; new target `15`.
- **Streak rule:** consecutive days on which the target was reached. Today counts only once it is logged; a day below the target or without an entry ends the streak; paused days are skipped.

| # | Action | Expected result |
|---|---|---|
| 1 | MGR creates and publishes `UAT12-<tag>`; sign out; P1 sets a goal on it with target `10`; **Goals** → **Goal history** on the card | "Current streak: 0 days · Longest streak: 0 days"; "Created with a target of 10 pages — T"; "No activity logged yet." |
| 2 | Close the history. Log T−5, T−4, T−3 = `10`, T−2 = `4`, T−1 = `10`. Open **Goal history** again | "Current streak: 1 day · Longest streak: 3 days" (T−1; T−5 to T−3; T−2 was missed; T is still open). Five days, newest first; T−2 shows "target 10 pages", 40%, no Achieved |
| 3 | Close the history, log T = `12`, open it again | "Current streak: 2 days · Longest streak: 3 days"; first day: T, 12 pages, target 10 pages, 120%, Achieved |
| 4 | Close the history, **Change target** to `15`, open it again | Newest change first: "Target changed to 15 pages — T", then "Created with a target of 10 pages — T". T: target 15 pages, 80%, no Achieved. T−1 to T−5 still "target 10 pages" with the same percent. "Current streak: 0 days · Longest streak: 3 days" |
| 5 | Open `<URL>/api/goals/N/history` | `history.streak` is `{"current":0,"longest":3,"asOf":"T"}` (T = today's date) and `history.days` has 6 rows |

### UAT-13 — Weekly and monthly summary
- **Category:** calculation
- **Requirement / AC:** FR-13, BR-10, BR-11, BR-13; AC-53..AC-56
- **Purpose:** the summary counts days, achievement, completion and totals correctly and uses corrected values.
- **Roles:** MGR (setup), P1
- **Preconditions:** signed out; no template named `UAT13-<tag>`. **Run it on day 5 of a month or later**, so that T−4 is in the same month as T.
- **Inputs:** template `UAT13-<tag>` (unit `pages`, 0–50); target `10`; entries T−4 = `10`, T−3 = `5`, T−1 = `20`, T = `10`; **no entry on T−2**.
- **Hand calculation (month):** the goal starts at its first entry, T−4. Days that count: T−4, T−3, T−2, T−1, T = 5. Achieved: T−4, T−1, T = 3. 3 ÷ 5 = 60%. Total 10 + 5 + 20 + 10 = 45.

Expected week row by the weekday of T (weeks run Monday to Sunday):

| T is a | This week | After **Previous** |
|---|---|---|
| Monday | achieved 1 of 1 days · 100% · 10 pages | achieved 2 of 4 days · 50% · 35 pages |
| Tuesday | achieved 2 of 2 days · 100% · 30 pages | achieved 1 of 3 days · 33.3% · 15 pages |
| Wednesday | achieved 2 of 3 days · 66.6% · 30 pages | achieved 1 of 2 days · 50% · 15 pages |
| Thursday | achieved 2 of 4 days · 50% · 35 pages | achieved 1 of 1 days · 100% · 10 pages |
| Friday, Saturday, Sunday | achieved 3 of 5 days · 60% · 45 pages | no row for `UAT13-<tag>` |

| # | Action | Expected result |
|---|---|---|
| 1 | MGR creates and publishes `UAT13-<tag>`; sign out; P1 sets a goal on it with target `10` and logs the four entries; reload and open **Goals** | Summary card with **Week** selected and the label Monday – Sunday of this week; row `UAT13-<tag>` (ACTIVE) as in the table, column "This week" |
| 2 | Click **Previous** | Label of the previous week; row as in the table, column "After Previous" |
| 3 | Click **Next** twice | Label of the next week; row "achieved 0 of 0 days", "—", "0 pages" |
| 4 | Click **Month**, then **Previous** / **Next** until the label is the month of T | Row "achieved 3 of 5 days", "60%", "45 pages". The line "Overall: A of B active days achieved" has A = sum of all achieved numbers and B = sum of all day numbers in the rows, and its percent is A ÷ B truncated to one decimal |
| 5 | On the goal card: **Edit** T−3, amount `10`, reason `typo`, **Save correction**; reload, **Goals**, **Month** | Row "achieved 4 of 5 days", "80%", "50 pages" |
| 6 | Open `<URL>/api/summaries?period=day` | `422` with code `VALIDATION_ERROR`, message "Choose a valid period.", detail `period` "Must be week or month" |

### UAT-14 — Reminders and Today's schedule
- **Category:** business rule / boundary / persistence
- **Requirement / AC:** FR-14, BR-12, BR-16, BR-14; AC-58..AC-62
- **Purpose:** a participant can keep up to 3 reminder times per goal, Today's schedule shows today's reminders of active goals, and nothing is sent.
- **Roles:** MGR (setup), P1
- **Preconditions:** signed out; no template named `UAT14-<tag>`.
- **Inputs:** template `UAT14-<tag>` (unit `pages`, 1–50); target `10`; times 07:30, 20:00 (all seven days), 06:15 (only the weekday of tomorrow), 21:00.

| # | Action | Expected result |
|---|---|---|
| 1 | MGR creates and publishes `UAT14-<tag>`; sign out; P1 sets a goal on it with target `10`; **Goals**, card section **Reminders** | "No reminders yet."; **Add reminder** is disabled until a time and at least one day are chosen |
| 2 | Time 20:00, tick all seven days, **Add reminder**; then 07:30 with all seven days | "Reminder added." each time; list "07:30 · Mon, Tue, Wed, Thu, Fri, Sat, Sun" above "20:00 · …". **Today's schedule** has "07:30 · UAT14-<tag>" and "20:00 · UAT14-<tag>" in time order, without a reload, and the text "Reminders are shown in the app only — nothing is sent." |
| 3 | Time 07:30, tick Mon, **Add reminder** | Error "This goal already has a reminder at that time."; the time and the day stay filled in |
| 4 | Untick Mon; time 06:15, tick only the weekday of tomorrow, **Add reminder** | Listed first in the card; **not** in Today's schedule |
| 5 | Time 21:00, tick Mon, **Add reminder** | Error "A goal can have at most 3 reminders."; still 3 reminders |
| 6 | Console: `call('POST','/api/goals/N/reminders',{time:'24:00',days:['MON']})` | `422` with code `VALIDATION_ERROR`, message "Invalid reminder.", detail field `time` |
| 7 | **Delete** on 20:00 | The row disappears from the card and from Today's schedule |
| 8 | Click **Pause**; reload, **Goals** | The card still lists 06:15 and 07:30; Today's schedule has no `UAT14-<tag>` row |
| 9 | Click **Resume**; reload, **Goals** | Today's schedule shows "07:30 · UAT14-<tag>" again |

### UAT-15 — Access to the new endpoints
- **Category:** forbidden role / ownership
- **Requirement / AC:** NFR-01, BR-05, BR-07; AC-37, AC-46, AC-52, AC-57, AC-63
- **Purpose:** goal changes, history, revisions, summaries and reminders of a participant cannot be read or changed by another participant, the Program Manager or a signed-out user.
- **Roles:** MGR, P1, P2, anonymous
- **Preconditions:** signed out; no template named `UAT15-<tag>`.
- **Inputs:** template `UAT15-<tag>` (unit `pages`, 1–50); P1 target `10`; P1 entry T = `10`; P1 reminder 07:30 on all seven days.
- **The nine requests** (Console, with the numbers of P1's goal `N`, entry `E`, reminder `R`):
  ```js
  await call('GET','/api/goals/N/history');
  await call('GET','/api/goals/N/entries/E/revisions');
  await call('GET','/api/goals/N/reminders');
  await call('PATCH','/api/goals/N',{dailyTarget:5});
  await call('PATCH','/api/goals/N/status',{status:'PAUSED'});
  await call('PATCH','/api/goals/N/entries/E',{value:1,reason:'x',version:0});
  await call('POST','/api/goals/N/reminders',{time:'09:00',days:['MON']});
  await call('DELETE','/api/goals/N/reminders/R');
  await call('GET','/api/goals/N/progress');
  ```

| # | Action | Expected result |
|---|---|---|
| 1 | MGR creates and publishes `UAT15-<tag>`; sign out; P1 sets the goal, logs T = `10`, adds the reminder; note `N`, `E`, `R` | Row 100% with Achieved; the reminder is in Today's schedule |
| 2 | **Sign out**; sign in as P2; run the nine requests | Nine times `404` with message "Goal not found." |
| 3 | P2 opens `<URL>/api/summaries?period=week` and `<URL>/api/reminders/today` | Neither contains `UAT15-<tag>` |
| 4 | **Sign out**; sign in as MGR; run the nine requests; open `<URL>/api/summaries?period=week` and `<URL>/api/reminders/today` | Every answer is `403` with code `FORBIDDEN`, message "You do not have permission to do this." |
| 5 | **Sign out**; on the sign-in page run the nine requests; open `<URL>/api/summaries?period=week` and `<URL>/api/reminders/today` | Every answer is `401` with code `UNAUTHENTICATED`, message "Please sign in." |
| 6 | Sign in as P1; **Goals** | Nothing changed: ACTIVE, "Daily target: 10 pages", T 10 pages 100% without Edited, one reminder 07:30 |

### UAT-16 — Re-check of the Lab 6 partner findings
- **Category:** regression of accepted findings
- **Requirement / AC:** #86 (F-02 v1.2, AC-08), #87 (F-05 D-08, AC-24), #88 (NFR-07, A-05)
- **Purpose:** the three corrections made after the Lab 6 exploratory test still work on this version. (#94, a long display name, needs a special seeded account; it is covered by the automated test TEST-L6-94.)
- **Roles:** MGR, P1
- **Preconditions:** signed out; no templates named `UAT16a/b/c-<tag>`.
- **Inputs:** `UAT16a-<tag>` (min, −10 to 0); `UAT16b-<tag>` (liters, 0.5–10.5), target `10`, entry T−1 = `9.99999999999`; `UAT16c-<tag>-` followed by 60 letters `A` (unit: 40 letters `m`, 1–60).

| # | Action | Expected result |
|---|---|---|
| 1 | Sign in as MGR; create `UAT16a-<tag>` with unit `min`, minimum `-10`, maximum `0` | The browser blocks the submit (minimum 0); no card added |
| 2 | Console: `call('POST','/api/templates',{name:'UAT16a-<tag>',unit:'min',minValue:-10,maxValue:0})` | `422` with code `INVALID_RANGE`, message "minValue must be 0 or more." |
| 3 | Create `UAT16b-<tag>` and publish it. Create `UAT16c-…` and leave it DRAFT. Look at the `UAT16c` card at about 1280 px and at 375 px width (DevTools device toolbar) | Name and unit wrap inside the card, the DRAFT badge is inside the card, the page does not scroll sideways at either width |
| 4 | **Sign out**; P1 sets a goal on `UAT16b-<tag>` with target `10` and logs T−1 = `9.99999999999` | Row 99.9% **without** Achieved; "Achieved 0 of 1 logged days" |

## 2. Coverage

UAT-01..UAT-09 cover the Sprint 1 criteria exactly as in `docs/labs/lab-06/uat-cases.md` §2. New criteria:

| AC | Case(s) | AC | Case(s) |
|---|---|---|---|
| AC-34, AC-36, AC-39 | UAT-10 | AC-48, AC-49, AC-50 | UAT-12 |
| AC-35 | UAT-10 #9 | AC-53, AC-54, AC-55 | UAT-13 |
| AC-37 | UAT-15 | AC-56 | UAT-13 #6 |
| AC-38 | UAT-10 #7–8 | AC-57 | UAT-15 #3–5 |
| AC-40, AC-41 | UAT-11 #2–4 | AC-58 | UAT-14 #2, #8–9 |
| AC-42, AC-43 | UAT-11 #7–11 | AC-59, AC-60 | UAT-14 #3, #5, #6 |
| AC-44, AC-45 | UAT-11 #6 | AC-61, AC-62 | UAT-14 #2, #4, #7–9 |
| AC-46, AC-52, AC-63 | UAT-15 | AC-08, AC-24 (Lab 6 findings) | UAT-16 |

Not testable by hand, covered by automated tests (`docs/traceability.md`): the Sprint 1 items listed in the Lab 6 file (AC-06, AC-22, AC-28, AC-30, AC-33); simultaneous requests (parts of AC-38, AC-43, AC-60: TEST-38c, TEST-43, TEST-60); goals saved before the migration (AC-47: TEST-47a..c); the change of day at midnight in Bangkok (AC-51 and part of AC-62: TEST-51, TEST-62); month lengths (part of AC-54: TEST-54u-b).

## 3. Execution record (one row per run)

Run `CP-F1` on `v0.5.0-rc1`, copied unchanged from the partner team's record (CPMS, Theme 6; received 2026-12-12 02:41 ICT; copy kept by the Product Team, SHA-256 `25c13b3fc38eef9a…`). Execution window 2026-12-11 22:53–22:54 ICT.

| Run ID | Case | Tester (name, team) | Observer | Date/time (Bangkok) | Version (tag / commit / revision) | Inputs used | Actual result (observed) | PASS / FAIL / BLOCKED | Reason if BLOCKED | Evidence IDs | Finding / Issue |
|---|---|---|---|---|---|---|---|---|---|---|---|
| CP-F1-10 | **UAT-10** | Supanut Watthanasimakorn, CPMS | — | 2026-12-11 22:53 ICT | `v0.5.0-rc1` / `5cddcab` / `sf4618437-00016-zzs` | `UAT10-CP-F1` (1–50 pages), target 10, T=5, T−1=5→10→12→10; stale v1=15; goal 2 entry 6 | Correction `200`, out-of-range `51`→`422`, no-change→`422 NO_CHANGE`, tab A `200`, stale tab B `409 STALE_ENTRY`, reload+correct `200`, 3 revisions stored, old entry `422 ENTRY_LOCKED` | **PASS** | — | `UAT-10-correction-history.png` | None |
| CP-F1-11 | **UAT-11** | Supanut Watthanasimakorn, CPMS | — | 2026-12-11 22:53 ICT | `v0.5.0-rc1` / `5cddcab` / `sf4618437-00016-zzs` | `UAT11-CP-F1` (1–50 pages), target 10→60(422)→20, pause, 2nd goal (5), archive 2nd, resume 1st | Target 60 `422`; target 20 keeps past achieved (`1/2`); paused POST/PATCH `409 GOAL_NOT_ACTIVE`; double-pause `409 INVALID_STATUS_CHANGE`; resume conflict `409`; archive `200` → resume `200`; archived status/target `409 GOAL_ARCHIVED`; 2 entries intact | **PASS** | — | `UAT-11-goal-changes-archive.png` | None |
| CP-F1-12 | **UAT-12** | Supanut Watthanasimakorn, CPMS | — | 2026-12-11 22:53 ICT | `v0.5.0-rc1` / `5cddcab` / `sf4618437-00016-zzs` | `UAT12-CP-F1` (1–50 pages), target 10→15, entries T−5..T−3=10, T−2=4, T−1=10, T=12 | Streaks: initial `0/0`, after 5 days `1/3`, after T=12 `2/3`, after target→15 `0/3`, `history.days` has 6 rows | **PASS** | — | API & UI check | None |
| CP-F1-13 | **UAT-13** | Supanut Watthanasimakorn, CPMS | — | 2026-12-11 22:53 ICT | `v0.5.0-rc1` / `5cddcab` / `sf4618437-00016-zzs` | `UAT13-CP-F1` (0–50 pages), target 10, T−4=10, T−3=5→10, T−1=20, T=10 (no T−2); `period=day` | Month before correction: `3/5` days (`60%`), total `45`; after T−3 correction: `4/5` days (`80%`), total `50`; `period=day`→`422 VALIDATION_ERROR` | **PASS** | — | `UAT-13-summary.png` | None |
| CP-F1-14 | **UAT-14** | Supanut Watthanasimakorn, CPMS | — | 2026-12-11 22:53 ICT | `v0.5.0-rc1` / `5cddcab` / `sf4618437-00016-zzs` | `UAT14-CP-F1` (1–50 pages), times 20:00, 07:30, dup 07:30, 06:15 (tomorrow), 4th 21:00, 24:00 | Add `20:00`/`07:30`→`201`, dup→`409`, `06:15`→`201`, 4th→`422`, `24:00`→`422`, delete `20:00`→`204`; paused goal absent from Today's schedule (`false`); resumed goal back in Today's schedule (`true`) | **PASS** | — | API & UI check | None |
| CP-F1-15 | **UAT-15** | Supanut Watthanasimakorn, CPMS | — | 2026-12-11 22:54 ICT | `v0.5.0-rc1` / `5cddcab` / `sf4618437-00016-zzs` | `UAT15-CP-F1`, 9 new endpoints + `/api/summaries?period=week` + `/api/reminders/today` across P2, MGR, anon | P2: 9× `404` + no leak in summaries/reminders; MGR: 11× `403`; anonymous: 11× `401` | **PASS** | — | API check | None |
| CP-F1-01 | **UAT-01** | Supanut Watthanasimakorn, CPMS | — | 2026-12-11 22:54 ICT | `v0.5.0-rc1` / `5cddcab` / `sf4618437-00016-zzs` | `UAT01-CP-F1` (1–120 min), target 30, T=45, T−1=20 (`UAT note`) | T=`150%` (`achieved=true`), T−1=`66.6%` (`achieved=false`), `achievedCount=1/2` | **PASS** | — | API check | None |
| CP-F1-02 | **UAT-02** | Supanut Watthanasimakorn, CPMS | — | 2026-12-11 22:54 ICT | `v0.5.0-rc1` / `5cddcab` / `sf4618437-00016-zzs` | `UAT02-CP-F1` (5–50 pages), target 10, values 4, 51, 5, 50, 10; dates T, T−1, T−6, T−7, T+1 | 4/51→`422`, 5/50/10(T−6)→`201`, T−7→`422 DATE_TOO_OLD`, T+1→`422 DATE_IN_FUTURE`, exactly 3 entries stored | **PASS** | — | API check | None |
| CP-F1-04 | **UAT-04** | Supanut Watthanasimakorn, CPMS | — | 2026-12-11 22:54 ICT | `v0.5.0-rc1` / `5cddcab` / `sf4618437-00016-zzs` | `UAT04-CP-F1` (1–20 glasses), P1 target 8, T=6; cross-access by P2, MGR, anon | P2 get/postEntry→`404`, postTemplate→`403`; MGR getGoals/postGoal→`403`; anon getGoals→`401` | **PASS** | — | API check | None |
| CP-F1-05 | **UAT-05** | Supanut Watthanasimakorn, CPMS | — | 2026-12-11 22:54 ICT | `v0.5.0-rc1` / `5cddcab` / `sf4618437-00016-zzs` | `UAT05-CP-F1` (100–20000 steps), target 8000, T=6000, dup T=9000, logout, 2nd session T−2=8000 | First T→`201`, duplicate T→`409`, `/api/auth/me` after sign-out→`401`, 2nd session T−2→`201`, 2 entries persisted across sessions | **PASS** | — | API check | None |
| — | UAT-03, 06, 07, 08, 09, 16 | — | — | — | — | Optional ("If time allows") | Not run | **not run** | — | — | — |

### 3.1 Run CP-F2 on the final release

Run `CP-F2` on `v1.0.0`, the three cases that the Product Team asked to repeat. The partner's record is in Thai; the rows below are the Product Team's English summary of it (received 2026-12-12, final version 16:14 ICT; copy kept by the Product Team, SHA-256 `2e69a70277696c7f…`). Evidence IDs are the partner's file names.

| Run ID | Case | Tester (name, team) | Observer | Date/time (Bangkok) | Version (tag / commit / revision) | Inputs used | Actual result (observed) | PASS / FAIL / BLOCKED | Reason if BLOCKED | Evidence IDs | Finding / Issue |
|---|---|---|---|---|---|---|---|---|---|---|---|
| CP-F2-01 | **UAT-01** | Pongrit, CPMS | — | 2026-12-12 14:32:08–14:32:54 ICT | `v1.0.0` / `4832c51` / `sf4618437-00017-ckq` | `UAT01-CP-F2` (minutes, 1–120), target 30, T=45, T−1=20 (`UAT note`) | Template DRAFT → PUBLISHED; "Goal saved."; "Achieved 0 of 0 logged days", then T `150%` with Achieved, T−1 `66.6%` without; newest date first without a reload; "Achieved 1 of 2" | **PASS** | — | `UAT-01-05-p1-entries-progress.png`, `UAT-01-05b-goal-card-only.png`, `UAT-01-run-log.json` | None |
| CP-F2-11 | **UAT-11** | Pongrit, CPMS | — | 2026-12-12 14:33:46–14:34:20 ICT | `v1.0.0` / `4832c51` / `sf4618437-00017-ckq` | `UAT11-CP-F2` (pages, 1–50), target 10 → 60 (refused) → 20, T=10, T−1=10; pause; second goal (5); archive it; resume the first | Same target: Save disabled; 60: range message, target stays 10; 20: T `50%`, T−1 still `100%`, "Achieved 1 of 2"; paused: no form, no Edit, POST/PATCH `409 GOAL_NOT_ACTIVE`, second pause `409 INVALID_STATUS_CHANGE`; resume conflict message; archive Cancel / OK; resume works after the archive; archived status/target `409 GOAL_ARCHIVED`; 2 entries intact | **PASS** | — | `UAT-11-04-target-20.png`, `UAT-11-07-archived.png`, `UAT-11-10-final-active-card-closeup.png`, `UAT-11-11-final-archived-card-closeup.png`, `UAT-11-run-log.json` | None |
| CP-F2-15 | **UAT-15** | Pongrit, CPMS | — | 2026-12-12 14:34:52–14:35:22 ICT | `v1.0.0` / `4832c51` / `sf4618437-00017-ckq` | `UAT15-CP-F2`, target 10, T=10, reminder 07:30 every day; goal 52, entry 94, reminder 14 | P2: 9 × `404`, nothing in summaries or reminders; MGR: 11 × `403`; signed out: 11 × `401`; P1's data unchanged afterwards | **PASS** | — | `UAT-15-04-mgr-summaries.png`, `UAT-15-05-anon-summaries.png`, `UAT-15-06b-p1-card-only.png`, `UAT-15-run-log.json` | None |

A case that was not run is recorded as not run, never as PASS. Report every failure as an Issue, one finding per Issue (see `handoff-final.md` §6). Never paste passwords, cookies or tokens.

## 4. Acceptance decision of the partner team

| Version (tag / commit / revision) | Decision (accepted / accepted with limitations / not accepted) | Reason and limitations | Names | Date/time (Bangkok) |
|---|---|---|---|---|
| `v0.5.0-rc1` / `5cddcab0a1cad3701b2f4db11d70e36b8ea662c1` / `sf4618437-00016-zzs` | **accepted** | All 10 Required Final UAT cases (**UAT-10..UAT-15** and **UAT-01, UAT-02, UAT-04, UAT-05**) passed (**10/10 PASS**) with zero defects found. Optional cases UAT-03, 06, 07, 08, 09, 16 were not run. | Supanut Watthanasimakorn (CPMS Team) | 2026-12-11 22:54 ICT |
| `v1.0.0` / `4832c5186fb51d31acc41c52a282f987c1063805` / `sf4618437-00017-ckq` | **accepted** | UAT-01, UAT-11 and UAT-15 passed (**3/3 PASS**), no defect found, no limitation of the application. The other cases were not repeated on this version. The partner's notes on its method are in §4.2. | Pongrit (CPMS Team) | 2026-12-12 15:00 ICT |

### 4.1 Product Team notes on run CP-F1 (not part of the partner's record)

- **Earlier attempt not recorded as a row.** The partner's record says the first attempt at 22:33 ICT got `503 not_ready` (a database pause, in the record's words) and that the run started after the database resumed. The rules above ask for a BLOCKED row for such an attempt; the record has none. No product behaviour was tested in that attempt.
- **How results were observed.** The data stored on the live application shows that the goals, entries and changes of all 10 cases were made between 22:53:52 and 22:54:10 ICT, about 18 seconds. That is too fast for a run by hand, so we read the run as made by a script; the record itself does not state the method. (Version 1.1 of this file said "about two minutes"; that was wrong.) Most actual results are recorded as API status codes and values (the Console helper in §0 and the API views); rows CP-F1-12 and CP-F1-14 say "API & UI check". UI-only expectations (for example the Edited badge, disabled buttons, browser messages) are therefore not recorded row by row.
- **Screenshots.** The record names three screenshots (`UAT-10-correction-history.png`, `UAT-11-goal-changes-archive.png`, `UAT-13-summary.png`). They were received on 2026-12-12 and are kept by the Product Team. Limits: the UAT-10 image was taken while the page was still loading, the UAT-13 image shows the Week view (the recorded values are for the month), and no image shows the three revisions of UAT-10. The Product Team read these three revisions on the live application (12 December) and they match the record.
- **Timing.** The record arrived after the proposed deadline in `handoff-final.md` (11 December 20:00 ICT); no later step depended on it.
- **Check by the Product Team.** Every observed value was compared with the expected results of §1 (for example UAT-12 streaks 0/0 → 1/3 → 2/3 → 0/3 with 6 history days; UAT-13 month 3/5 days 60 % total 45, then 4/5 days 80 % total 50; UAT-15 9 × 404, 11 × 403, 11 × 401): all match.
- **Findings.** None, so there is nothing to triage (`docs/labs/lab-06/triage.md` rules); no `[UAT-Final]` Issue was opened.
- **Final version.** Product code is unchanged from `v0.5.0-rc1` to the code freeze `1f76755` (`docs/evidence/final/diff-rc-final.txt`). The partner team re-ran UAT-01, UAT-11 and UAT-15 on `v1.0.0`: run `CP-F2`, §3.1.

### 4.2 Product Team notes on run CP-F2 (not part of the partner's record)

- **Method, as stated by the partner.** The Product Team asked for a run by hand. The partner used Playwright, controlled by Claude (AI), which clicked and typed in the real web pages step by step; the Console helper of §0 was used where a case asks for it. Texts, badges, disabled buttons and row order were read by the script, not by a person.
- **Limits of the evidence, as stated by the partner.** There is no image of the Console; the 401 / 403 / 404 / 409 results are in the JSON logs. The partner could not verify the Cloud Run revision from outside and used the one we gave; it did check the commit of the tag `v1.0.0`. The revision is confirmed by our own `gcloud` record (`docs/evidence/final/v1.0.0-checks.md` §1).
- **First attempt of UAT-01.** The partner's script stopped at step 7 because it read the card while "Loading entries..." was shown; the partner corrected the script and continued on the same data. The JSON log covers the steps from 7 on; the earlier steps are in the written record.
- **Two versions of the record.** The first version named the group instead of a person, gave a decision time before the test, and said "accepted with limitations" without naming a limitation. The Product Team asked for these points to be completed. In the final version the results, images and logs are unchanged; the partner changed the name, the decision and its time, and added the notes on the method.
- **Check by the Product Team.** Every observed value was compared with the expected results of §1, with the images and logs, and with the data on the live application (goals 49–52, entries 90–94, reminder 14): all match. Older data of P1 is unchanged.
- **Findings.** None; no `[UAT-Final]` Issue was opened.
