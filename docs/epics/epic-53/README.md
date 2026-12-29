---
purpose: "Epic 53 pack: Progress"
status: completed-with-gaps
last-verified: 2026-12-29
type: epic
---

# Epic 53: Progress

**Status:** completed-with-gaps

## Goal

A learner sees what they have studied, by skill and by week. Today the page shows only foundation sections and
radicals, so daily study does not appear anywhere.

## Scope

**In:** `progress`, `progress-empty`, `exams` and their loading, error and ended-sign-in states; the study-activity
definition; `today-back` and the speaking nudge reading it; the sandhi drill saving its result.

**Out:** per-word listening and speaking records -> 56; "See results" and the HSK goal -> 55; reader steps -> 54; foundation and radical
pages -> 57.

## Seam contracts

- `GET /v1/progress/summary?tzOffsetMinutes=` (signed in) -> `ProgressSummary` in `packages/shared-types`:
  `{ level: 1, words: { total, read, hear: null, say: null }, characters: { total, write }, week: { days, reviews },
hasActivity }` — used by the Progress page.
- **Study activity** (roadmap contract "What counts as activity for Progress"), one list in the backend, used by 51,
  54, 55 and 56: card ratings, finished quizzes, finished mock exams, reading, speaking logs, a finished listening
  practice. A later epic adds its action to this list.
- `tzOffsetMinutes` is minutes **east** of UTC, the client sends `-new Date().getTimezoneOffset()` (UTC+7 is `420`).
- A new backend module, `modules/progress`, holds the study-activity reader and the summary endpoint. It reads
  through the `activity`, `exam-prep`, `readers` and `review` barrels, each adding the read method it needs; the
  assistant and speaking-guardrail modules import the reader from it. It is not put in `activity`, which `readers`
  already imports.
- `daysSinceLastReview` in the daily step list is renamed `daysSinceLastActivity` — used by Today.
- Route `/progress/exams`, owned by the Progress tab.

## Values and where they come from

| Value on screen                     | Source                                                                                                | Rule                                                                         |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| "HSK 1, of N words"                 | `WordHskLevel`, level 1                                                                               | counted, never written into the text                                         |
| Read                                | `SrsCardState`, `word`, `digital_recognition`                                                         | level 1 words with `correctCount` > 0                                        |
| Hear                                | none                                                                                                  | **stub**: no screen rates listening; "Hear and Say not counted yet"; epic 56 |
| Say                                 | none                                                                                                  | **stub**, on the same line as Hear; epic 56                                  |
| Write, of N writing-list characters | `SrsCardState`, `character`, `handwriting`; `CharacterHskLevel` level 1 with `isHskHandwritingSubset` | `correctCount` > 0; both numbers over this one set (72 today, counted)       |
| This week: days                     | study activity, Monday to now, the learner's local time                                               | distinct local dates                                                         |
| This week: reviews                  | `review_rating` events in the same week                                                               | count; includes writing, typing and quiz-miss ratings                        |
| Mock exam rows                      | `GET /v1/exam-prep/attempts`                                                                          | level, part, score, date; newest first                                       |
| Quiz rows                           | `GET /v1/quiz/attempts`                                                                               | the server returns completed only, newest `completedAt` first, at most 20    |

No database migration. A new activity type, `listening_practice_completed`, is added to the shared-types list and
union and to the backend event schema. `PUT /v1/preferences/first-run` records it when it receives `toneCheck` with
`skipped: false`, which only a finished practice sends; no new route. An offline finish is not counted, and a retried
request may add a second event, which changes no day count.

## Each kind of user

| User                      | Progress tab                                                      | `/progress/exams`        |
| ------------------------- | ----------------------------------------------------------------- | ------------------------ |
| Guest                     | `progress-guest`: invite to create an account; no request is sent | redirects to `/progress` |
| New account, nothing done | `progress-empty`                                                  | `exams-empty`            |
| Has activity              | `progress`; zeros are real zeros                                  | list                     |
| Offline or a failed load  | `progress-error` with "Try again"; never zeros                    | `exams-error`            |

Stale saved data: nothing from this epic is kept on the device; each visit reads again.

## An ended or unresolved sign-in

`/progress` and `/progress/exams` decide in this order: auth resolving -> the loading frame; `sessionExpired` -> the
existing banner over `progress-expired` or `exams-expired`; guest -> `progress-guest` (`/progress/exams` redirects to
`/progress`). `RegisteredOnlyRoute` is not reused: it treats an ended sign-in as a guest.

## Impact

- `ProgressPage`, `ProgressSummaryCard` and `useProgressSummary` are replaced. The foundation-section and radical
  counts leave this page; they stay on their own pages.
- `ReviewLog` is read by the speaking nudge and by nothing that writes it, so the nudge sees no card study. It reads
  study activity instead. The table stays.
- `today-back` appears after 3 days with no study activity, not only no card ratings.
- Its "See everything waiting" moves from `/progress`, which now shows nothing waiting, to the due-word review
  (`/session?type=word&filter=due`) until epic 57. The "Review session" link on the old Progress page is removed.
- Rename callers: `packages/shared-types`, `todayScreen.ts`, the Today tests, `apps/frontend/e2e/screens.e2e.mjs`.
- `countReviewLogsBetween` and `SrsReadingActivityReader` are removed once the nudge reads study activity.

## Stubs

| Stub                            | Why                                                                    | Unblocked by                             |
| ------------------------------- | ---------------------------------------------------------------------- | ---------------------------------------- |
| "Hear and Say not counted yet"  | no screen rates listening, and judging speech needs a person           | epic 56 (roadmap "Carried from epic 53") |
| No "See results" on a past exam | only level, part and score are stored; the results screen is epic 55's | epic 55                                  |

## Stories

| #    | Story                                         | Status    | Commit   |
| ---- | --------------------------------------------- | --------- | -------- |
| 53-1 | [Study activity](story-53-1-activity.md)      | completed | 870acd07 |
| 53-2 | [Progress numbers](story-53-2-summary.md)     | completed | d090c926 |
| 53-3 | [Progress screen](story-53-3-screen.md)       | completed | 67469ed3 |
| 53-4 | [Past exams and quizzes](story-53-4-exams.md) | completed | 024b1557 |
| 53-5 | [Screen check](story-53-5-screen-check.md)    | completed | 15d69c7a |

## Acceptance criteria

- [x] After one daily session on a new account, Read and "This week" are above zero (walk on a real backend).
      Met: real-backend walk; new account Read 5, This week 1 day / 5 reviews.
- [x] A day with only a mock exam, a quiz, a sandhi drill or listening practice counts as a study day, and
      `today-back` does not appear after it. Met: `apps/backend/tests/integration/study-activity-reader.test.ts`
      ("counts each study source ..."); `apps/backend/src/modules/assistant/__tests__/DailyStepListService.test.ts`
      (daysSinceLastActivity 3); `apps/frontend/src/features/today/components/__tests__/TodayBackView.test.tsx`.
- [ ] Tests: a study action just before and just after Monday 00:00 local falls in different weeks; "reviews" counts
      ratings only; a word tagged at two levels is counted once.
      Met: `apps/backend/tests/integration/progress-summary.test.ts` ("a study action just before Monday 00:00 local ..."
      and "reviews counts card ratings only ..."). Open: no test case for a word at two levels; the level-1 query is
      distinct by word (`ProgressSummaryRepository`), the seed-total test only reads distinct ids.
- [x] No number is shown when its source failed to load. Met: `apps/frontend/src/pages/__tests__/ProgressPage.test.tsx`
      ("a failed read shows the error frame with no numbers ...", "offline shows the offline error frame with no numbers ...").
- [x] The screens match their frames: `EPIC=53` `e2e:screens` green, and each screenshot laid over its frame. Met:
      194 PASS / 0 FAIL; overlays in `verification-artifacts/screens` (git-ignored). Caveat: the screen check does not
      compare a control's position or a notice's title and tone (see open items).

No criterion needs a person to judge sound or speech.

## Decisions

- **Four skills, stub what needs a person (2026-12-29)** — owner: show Hear, Say, Read and Write; Say is a stub.
- **Hear is a stub too; Write counts the writing list; "See everything waiting" opens the due review (2026-12-29)** —
  owner, after the plan audit.
- **Counted = right at least once (2026-12-29)** — owner.
- **Any study action counts (2026-12-29)** — owner; "reviews" counts card ratings only; the week starts Monday.
- **Past exams list scores only (2026-12-29)** — owner.
- **Level 1 is fixed** until epic 55 adds the HSK goal; the frame draws "HSK 1".
- **Sandhi drill pass mark is 0.7 (2026-12-29)** — owner, after the wireframe audit: the drill screen says 70%, so a
  drill saved with score/total is `passed` at 70% or more. Replaces the 0.6 chosen at build time.
- **Loading a passage is not study (2026-12-29)** — owner, after the wireframe audit: `reader_tokens_opened` is not on
  the study-activity list, because the daily run loads a passage before the learner reads it. Reading counts through
  an opened word (`pinyin_reveal_logged`) and the reading session.
- **Epic closes completed-with-gaps (2026-12-29)** — owner: close with the two-level test open and the gate 11 judgement recorded as an exception.

## Design note

Spine `Box`, `Button`, `Alert`, `Skeleton`; no new component. Frames to approve with this plan, beyond the three the
roadmap drew: `progress-guest`, `progress-loading`, `progress-error`, `progress-expired`, `exams-empty`,
`exams-loading`, `exams-error`, `exams-expired`, and three changes: the Hear/Say and writing-list wording on
`progress`, quiz rows with "Take a quiz" on `exams`, and the target of "See everything waiting" on `today-back`.

## Verification (at close)

Run 2026-12-29 on branch `epic-53-progress`, HEAD `f69d2b20` plus this close commit (no code change since `f69d2b20`).
Rows marked "carried" are the results from the close request, measured at `5ca94100` content; they were not re-run for
this commit.

| Gate                      | Command                                                        | Result                                                                                                                                                                                                                                                                                            |
| ------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tier 2 row 13             | `npm run check` (13 gates)                                     | pass, 13/13 (re-run in this commit)                                                                                                                                                                                                                                                               |
| format (gate 1)           | `npm run format:check`                                         | re-run in this commit (see the last line of this table)                                                                                                                                                                                                                                           |
| lint (gate 2)             | `npm run lint`                                                 | carried: 0 errors, 34 warnings, all in files this epic did not change                                                                                                                                                                                                                             |
| CSS lint (gate 3)         | `npm run lint:css --workspace=@mandarin/frontend`              | carried: exit 0                                                                                                                                                                                                                                                                                   |
| build (gate 4)            | `npm run build`                                                | carried: exit 0                                                                                                                                                                                                                                                                                   |
| commit message (gate 21)  | `npm run check:commit-message`                                 | re-run in this commit: 9 checked, 0 findings, 1 warning; re-run after this commit lands                                                                                                                                                                                                           |
| gate 6 full tests         | `npm run test:full`                                            | carried: backend 377 files, 3826 tests pass; frontend 347 files, 2784 pass; shared 1 file, 16 pass; Node 26.15.1. CI runs Node 24 (not re-run here; passing on 24 too per the close request)                                                                                                      |
| gate 10 backend typecheck | `npm run typecheck --workspace=@mandarin/backend`              | carried: exit 0                                                                                                                                                                                                                                                                                   |
| gate 7 storybook          | `npm run test-storybook --workspace=@mandarin/frontend`        | carried: 69 files, 299 pass; `check:registry-stories`, `check:module-boundaries`, `check:page-inventory` exit 0                                                                                                                                                                                   |
| integration               | `npm run test:integration --workspace=@mandarin/backend`       | carried: 69 files, 568 tests pass, on disposable `pinyinpal_test` in container `pinyinpal-audit-db` (localhost:5433), not Neon                                                                                                                                                                    |
| gate 24 screens           | `EPIC=53 npm run e2e:screens --workspace=@mandarin/frontend`   | carried: 194 PASS, 0 FAIL                                                                                                                                                                                                                                                                         |
| design (foundation)       | `npm run design-audit:foundation`                              | carried: exit 0; page-anatomy findings 0 of 693                                                                                                                                                                                                                                                   |
| DESIGN.md lint            | `npx @google/design.md lint DESIGN.md`                         | carried: exit 0                                                                                                                                                                                                                                                                                   |
| 11                        | frontend audit (`.claude/skills/frontend-audit/SKILL.md`)      | PASS with an owner-accepted exception. Machine half passes (rows above). The judgement rubric (uiux-fundamentals per surface, full userflow walk) was not executed; the owner's decision of 2026-12-29 was relayed by the coordinator (question tool; the record itself was not seen in this run) |
| 12                        | backend audit (`.claude/skills/backend-audit/SKILL.md`)        | PASS (carried from the close request; not re-run in this commit) on the epic's diff, no HIGH. One LOW: `progressSummaryService.ts` builds `/v1/progress/summary` as a literal, not a `ROUTE_PATTERNS` entry (the route exists in the router). Open item                                           |
| real-backend walk         | local backend on `pinyinpal-audit-db`                          | carried: guest, new account, returning account walked at mobile and desktop width (what was not walked: see Open at close)                                                                                                                                                                        |
| epic close check          | `npm run epic:close -- --check`                                | re-run in this commit: no findings on epic 53 (gate 11 recorded as PASS with an owner-accepted exception). Twelve findings remain on epics 37-45, 47, 48, 50 (owner-ack and epic 40 gate 11), predating this epic; not touched here                                                               |
| system map                | `npm run generate:system-map`, then `npm run check:system-map` | regenerated and checked in this commit (see the verification note below the table)                                                                                                                                                                                                                |

Route check: `GET /v1/progress/summary` is declared in `apps/backend/src/modules/progress/nest/progress-nest.controller.ts`
(a literal path, not a `ROUTE_PATTERNS` entry). `GET /v1/exam-prep/attempts` matches `ROUTE_PATTERNS.examPrepAttempts`;
`GET /v1/quiz/attempts` matches `ROUTE_PATTERNS.quizAttempts`.

### Surface table (at close)

| Surface                                           | Outcome                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/architecture.md`                            | opened, fixed: line 75 lists 36 modules including `progress` (`apps/backend/src/modules/` has 36 folders, measured 2026-12-29); last-verified and Last Updated bumped to 2026-12-29                                                                                                                                                                                                                                                                                                           |
| `README.md`                                       | opened: line 11 calls the Progress page a placeholder, which is stale (it shows counts since 53-3). Not edited: outside this close's fix set; open item                                                                                                                                                                                                                                                                                                                                       |
| `apps/backend/README.md`                          | opened, fixed: `GET /api/v1/progress/summary` row added (`progress-nest.controller.ts`, signed in). Quiz rows match `quiz-nest.controller.ts` (POST attempts, POST answers, PUT complete, GET attempts). `GET /v1/exam-prep/attempts` matches `exam-prep-nest.controller.ts` on verb and path under `/v1`; the global prefix is `/api` (`configure-app.ts`), and the exam-prep and goal-router rows omit it while the quiz rows include it. That mixed convention predates epic 53; open item |
| `apps/frontend/README.md`                         | opened: line 99 lists the five tabs (Today, Read, Speak, HSK, Progress), which matches the code. No other Progress claim measured; otherwise not re-measured this close                                                                                                                                                                                                                                                                                                                       |
| `docs/knowledge-base/`                            | no new practice                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `docs/guides/`                                    | opened by grep: `conventions/api-client.md`, `conventions/frontend.md`, `conventions/naming-standards.md`, `setup/frontend-development.md`, `testing/backend.md` and `dev-flow-visualization.html` use `/api/v1/progress` (or `/api/v1/progress/phase-gates`) as example paths; no such route exists (only `/v1/progress/summary`). Pre-existing; not edited; open item. KF-011 in `known-failures.md` unchanged                                                                              |
| `docs/coverage.md` and generated `docs/README.md` | regenerated; no diff; `check:system-map` pass                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Epic and story docs                               | epic 53 README: this close record; story docs not re-measured this close                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `apps/backend/docs/design.md`                     | opened, fixed: line 128 now says 36 modules; last-verified and Last Updated bumped to 2026-12-29. The `covers:` list has 35 names (`session-run` missing) and `check:system-map` warns 35/36 missing `session-run`: pre-existing from epic 52, kept as a named open item. Line 209 ("28 feature modules") not re-measured                                                                                                                                                                     |
| `.claude/rules/`                                  | `git diff 7930f225 HEAD -- .claude/rules` is empty: no rule changed by this epic                                                                                                                                                                                                                                                                                                                                                                                                              |

## Open at close

- Hear and Say are not counted yet: stub until epic 56.
- Past exams have no "See results": epic 55.
- Not checked: screen reader, keyboard, a desktop walk, offline on a real backend, a speaking log.
- The reader-load counting fix (loading a passage is not study) is covered by tests only; not walked in the browser.
- The screen check does not compare a control's position or a notice's title and tone.
- Gate 11 judgement rubric not run; exception accepted in the close request, 2026-12-29 (above).
- AC "a word tagged at two levels is counted once": no dedicated test (above). The header comment of `apps/backend/tests/integration/progress-summary.test.ts` says the file covers this case; no test case does.
- Progress summary route is a literal in `progressSummaryService.ts`, not in `ROUTE_PATTERNS` (LOW). `packages/shared-constants/src/index.js` has no progress entry.
- Fix commits after the story commits: `5ca94100` (wireframe audit findings) and `f69d2b20` (Node 26 unit test run). The story table keeps the story commits.
