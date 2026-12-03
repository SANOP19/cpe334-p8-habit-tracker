# HabitPulse — Final UAT handoff (Final Delivery)

| Version | Date | Author | Reviewer | Change |
|---|---|---|---|---|
| 1.0 | 2026-12-03 | Nitithorn Ketkaew | Nara Kosiyaporn | First version (Issue #134). It replaces the scope and version of the Lab 6 handoff (`docs/labs/lab-06/handoff.md`) |

## 1. Product and teams

| Item | Details |
|---|---|
| Product | HabitPulse — Habit and Activity Tracking System (CPE 334, Theme 8) |
| Product Team | YaWan (team 31, section 131): Nitithorn Ketkaew (67070505203, `@SANOP19`), Nara Kosiyaporn (67070505218, `@narakosi-dev`) |
| Partner (UAT) Team | CPMS Team — Course Project Management System (Theme 6) |
| Contact | Our shared group chat |
| Repository | https://github.com/SANOP19/cpe334-p8-habit-tracker |

## 2. Release under test

| Item | Value |
|---|---|
| Live URL | https://sf4618437-4d7hbszvwq-as.a.run.app (the first load may take a few seconds) |
| Version | tag `v0.5.0-rc1`, commit `5cddcab0a1cad3701b2f4db11d70e36b8ea662c1`, Cloud Run revision `sf4618437-00016-zzs` |
| Next version | `v1.0.0`, planned for 12 December. It follows `v0.5.0-rc1`; only tests, documents and accepted defect fixes are planned between them |

**New since the version accepted in Lab 6 (`v0.2.5-lab6`):** entry correction with history (Lab 7) · goal target change, pause, resume and archive (F-06) · goal history and streak (F-07) · weekly and monthly summary (F-08) · reminders and Today's schedule, shown in the app only (F-09).

**Out of scope:** sending real notifications; deleting templates, goals or entries; editing templates; sign-up and password reset.

## 3. What to test

All steps and expected results are in [uat-cases-final.md](https://github.com/SANOP19/cpe334-p8-habit-tracker/blob/staging/sprint-3/docs/uat/uat-cases-final.md) (§0 rules and Console helper, §1 cases, §3 execution record, §4 decision).

| Order | Cases |
|---|---|
| 1. Required: new since Lab 6 | UAT-10 entry correction · UAT-11 goal changes · UAT-12 history and streak · UAT-13 summary · UAT-14 reminders · UAT-15 access |
| 2. Required: affected main journeys | UAT-01 normal journey · UAT-02 entry rules · UAT-04 ownership and roles · UAT-05 duplicate, sign-out, persistence |
| 3. If time allows | UAT-03 · UAT-06 · UAT-07 · UAT-08 · UAT-09 · UAT-16 re-check of your Lab 6 findings |

- Use a new `<tag>` for every run. Existing data from earlier tests may stay.
- Do not run date steps between 23:45 and 00:15 Bangkok time. Run UAT-13 on day 5 of a month or later.
- Extra exploratory tests are welcome.

## 4. Accounts

| Label | Role | Login email | Display name |
|---|---|---|---|
| MGR | Program Manager | `manager@example.test` | Dr. Morgan Staff |
| P1 | Participant | `participant@example.test` | Alex Student |
| P2 | Participant | `participant2@example.test` | Blake Student |

All accounts are synthetic. Passwords are sent by private message only. If two testers work at the same time, use different tags: both see the same data.

## 5. What we need back

1. One row per run in the form of §3 of the cases file: tester and team, date and time, version, inputs, what you **observed**, PASS / FAIL / BLOCKED with the reason. A case that was not run stays "not run".
2. Screenshots of the key steps, without passwords, cookies or tokens.
3. A **written acceptance decision** (§4 of the cases file): accepted, accepted with limitations, or not accepted, with the version, names and time.

Proposed deadline: **11 December 2026, 20:00 ICT**. After the release of `v1.0.0` we ask you to run UAT-01, UAT-11 and UAT-15 again on the new version, about 15 minutes.

## 6. Findings

- One GitHub Issue per finding: https://github.com/SANOP19/cpe334-p8-habit-tracker/issues, form **"UAT finding (Lab 6)"** (we reuse it; write `[UAT-Final]` at the start of the title).
- Severity: **critical** = data leak, data loss or product unusable · **major** = a core rule is wrong or the main flow is blocked without a workaround · **minor** = wrong status, message or display with an easy workaround and no wrong data.
- Tell us in the group chat after you open the Issue. We answer each finding with a decision and the reason, and ask you to re-test every fix.

## 7. Deploy rule

We do not deploy while you are testing. A new version is announced in the group chat before it is deployed, with its tag, commit and revision.

## 8. Known limitations (not findings)

- Reminders are never sent (BR-12).
- Corrections are kept for ever and shown without paging (TD-2).
- The Summary card is refreshed when the Goals page is loaded, not after each entry.
- Rules that cannot be checked by hand are listed in §2 of the cases file with their automated tests.
