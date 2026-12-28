---
purpose: "Epic 51 plan: Today and daily session, the /session run, word sheet, focus store and persistence"
status: completed-with-gaps
last-verified: 2026-12-28
type: epic
---

# Epic 51: Today and daily session

**Status:** completed-with-gaps

## Goal

Give the learner one Start on Today that runs what is due, from the first prompt to the summary, for the everyday
and HSK focus, so the daily session is the main path of the redesign.

## Scope

**In:** the `/` Today screens for everyday and HSK (`today-everyday`, `today-hsk`, `today-back`, `today-done`,
`today-loading`, `today-error`, `today-offline`, `today-resume`); the `/session` run from front to summary
(`session-front` through `session-summary`, including the write step); the new-word and word-sheet screens
(`session-new`, `session-new-answer`, `session-word-ni`, `session-word-xihuan`, `session-word-he`, `session-word-cha`,
`session-word-ma`); the focus store; the daily step list; resume, save-failure and expired states
(`session-savefail`, `session-expired`); keeping and resending unsaved ratings (`ratingOutbox`).

**Out:** guest Today and guest sample -> epic 52; Progress counts -> epic 53; reader and character screens -> epic 54;
HSK new, resume, write and quiz pages -> epic 55; menu and Sheet close -> epic 50 (done).

### Screens owned and affected

- **Owned (26):** the screen map row for epic 51 in [`docs/planning/epics-50-58.md`](../../planning/epics-50-58.md#screen-map),
  the same 26 ids listed in story 51-1 to 51-10 below.
- **Guests:** `/` keeps the current guest dashboard until epic 52; Today is for a signed-in learner.
- **`/session` callers:** bare `/session` becomes the daily run; `/session?type=&filter=` keeps today's review
  (linked from `QuizResults`) until epic 57. `ProgressPage`, `ReviewComplete` and the legacy redirects are checked.
- **Affected:** `today-everyday` (the `/` route, currently the dashboard, which epic 50 left in place and this epic rebuilt;
  `apps/frontend/e2e/screens.e2e.mjs` gives it no `rebuiltIn`, only a `textDiffers` entry for epic 56); the top bar and tabs on `/` and `/session` (`tabs.ts`
  already hides the tabs on `/session` while the session runs); `/session` callers `DailyPlanStrip` and
  `ReviewPage` in `apps/frontend/src/pages/practices/ReviewPage.tsx`.

## Seam contracts

- **Daily step list** — type in `packages/shared-types`, shape `{ steps: [{ kind, count, estimateMinutes }],
totalEstimateMinutes }`, with a GET route whose path is set in story 51-2 — owned by 51; consumed by 54 and 55.
- **Focus** — type `'everyday' | 'hsk'`, stored per user, with a guest value in local storage (decided, question 2) — owned by 51;
  consumed by 52 and 55.
- **Word sheet** — component (opens in the shared `Sheet` from epic 50; saves through the existing `useSaveWord`) — owned by 51; consumed by 54
  and 57.
- **Routes** — `/` renders Today; `/session` is the run, which hides the tabs (`TAB_HIDDEN_SCREENS` in
  `apps/frontend/src/shared/constants/tabs.ts`, `sessionOnly: true`) — owned by 50, used by 51.

## Stories

| #     | Story                                                                   | Status    | Commit             |
| ----- | ----------------------------------------------------------------------- | --------- | ------------------ |
| 51-1  | [Focus store](story-51-1-focus-store.md)                                | completed | 91c19d23           |
| 51-2  | [Daily step list and route](story-51-2-step-list.md)                    | completed | 98f7522b           |
| 51-3  | [Word sheet](story-51-3-word-sheet.md)                                  | completed | a8895b21           |
| 51-4  | [Today everyday and HSK views](story-51-4-today-views.md)               | completed | 912ea9f5           |
| 51-5  | [Today states](story-51-5-today-states.md)                              | completed | c30ee8b5           |
| 51-6  | [Run core](story-51-6-run-core.md)                                      | completed | c3dc6215, 662ff1fd |
| 51-7  | [Write step](story-51-7-write-step.md)                                  | completed | 6b5f6b9d           |
| 51-8  | [Summary and new words](story-51-8-summary-new.md)                      | completed | 3e27fb5d           |
| 51-9  | [Persistence: resume, save failure, expired](story-51-9-persistence.md) | completed | 9a0cae0a           |
| 51-10 | [Screen check](story-51-10-screen-check.md)                             | completed | 8512f0aa           |

## Acceptance criteria

Frames are read from the wireframe at 360px.

- [x] **Today:** title with Menu on the title row, then the focus toggle (spine `Button` `control` /
      `control-active`, `aria-pressed`), the plan card, a full-width primary Start and the secondary card or buttons;
      tabs at the bottom.
- [ ] **Run:** Close top left, "Step n of 4" top right, a progress bar (spine `Progress`) under them; the main button
      full width at the bottom with "Skip this" above it; no tabs.
      Not ticked: the everyday run reads "of 3" (owner-accepted difference, 2026-12-28); the HSK run reads "of 4".
- [x] `/session` runs the steps in order: front, answer or miss, read, write where due, sentence, summary.
- [x] A word opens in the shared `Sheet` (epic 50), not a new overlay. "Answer saved" is inline text on
      `session-read-rated`, not a Toast.
- [x] The daily step list returns `{ steps, totalEstimateMinutes }` from a fixed per-step rule; the total is not
      rounded to 5.
- [x] A rating that fails to send is kept by `ratingOutbox` and sent later: offline, `session-savefail` and
      `session-expired`.
- [ ] No hardcoded colour, spacing, size, duration or `z-index` in the new CSS; every value reads `var(--token)`.
      Not ticked: `apps/frontend/src/features/session/components/WriteSteps.css` sets `--canvas-size: 160px` and `border: 1px dashed`; stylelint passes. Unmet at close; the owner deferred the fix to a later epic (2026-12-28, see Close decisions).
- [x] The screen check (`screens.e2e.mjs`, `EPIC` = 51) covers all 26 ids; each is also laid over the wireframe.
- [ ] Every owned screen matches its frame, controls (variant and text), states and value sources as recorded in the
      story docs' "Screens" tables. The owner's answers to open questions 2 to 11 are in Decisions; a change to one needs the owner's sign-off first.
      Not ticked: the everyday "of 3" difference under the Run item above is not a frame match (owner-accepted, 2026-12-28). The "moved up" row is owner-accepted and no longer holds this item.

## Data the wireframe shows

| Line                                                          | Source                                                                                       |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| "96% words you know"                                          | the passage's stored `knownWordRatio`                                                        |
| "120 left at HSK 1"                                           | `Word.hskLevel` 1 rows with no review record for the learner                                 |
| "3 words moved up"                                            | ratings of this run that lengthened a card's interval                                        |
| "next review tomorrow, about 10 words"                        | the learner's `SrsCardState` rows due the next day                                           |
| "8 strokes written, 9 needed"                                 | strokes on the canvas against the character's stroke data, compared in the browser           |
| the miss tip ("Keep the first low...") and "Play slowly" text | fixed tips chosen by the word's tones (question 9, revised 2026-12-28)                       |
| "About N minutes", "Review N words"                           | the fixed per-step rule in 51-2, summed and not rounded (decided, question 3)                |
| "Speaking this week: 20 of 60 minutes"                        | epic 56 owns the value; no source yet, so it is a later-epic difference                      |
| focus (`everyday` / `hsk`)                                    | the focus store in 51-1: a user column; a guest value in local storage (decided, question 2) |
| rating that fails to send                                     | `apps/frontend/src/features/review/services/ratingOutbox.ts`, used by the run (51-9)         |

## Deferrals

- Guest Today and guest sample -> epic 52 (needs the focus store from 51).
- Progress counts -> epic 53.
- Reader and character screens -> epic 54 (consumes the step list and word sheet).
- HSK new, resume, write and quiz pages -> epic 55.
- Starting a session with no connection -> not v1.
- Exact time estimate beyond the fixed per-step rule -> not v1.
- "Report" on an answer (opens `#feedback`) -> epic 57.
- "Save by creating an account" on the summary (guests) -> epic 52.
- "Speaking this week" card on `today-everyday` -> epic 56 (owns the value source).

## Launch preconditions

None. This epic adds no deploy step that an owner runs outside the epic.

## Verification (at close)

**Gates at close (HEAD `34074ddf`, the CSS fix; the close commit follows, 2026-12-28, run by `epic-close`).** Each row names the command and its result. Raw output is in `logs/` (local, gitignored).

| Gate                   | Command                                                                                             | Result                                                                                                                                                                                                          |
| ---------------------- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 Format               | `npm run format:check`                                                                              | exit 0, all matched files pass                                                                                                                                                                                  |
| 2 Lint                 | `npm run lint`                                                                                      | exit 0, 0 errors, 34 warnings                                                                                                                                                                                   |
| 3 CSS lint             | `npm run lint:css --workspace=@mandarin/frontend`                                                   | exit 0                                                                                                                                                                                                          |
| 4 Build                | `npm run build`                                                                                     | exit 0                                                                                                                                                                                                          |
| 21 Commit message      | `npm run check:commit-message`                                                                      | exit 0, every checked commit follows the template                                                                                                                                                               |
| 6 Full tests, backend  | `npm run test:full --workspace=@mandarin/backend`                                                   | exit 0, 371 files, 3765 tests pass                                                                                                                                                                              |
| 6 Full tests, frontend | `NODE_OPTIONS=--no-experimental-webstorage npm run test:full --workspace=@mandarin/frontend`        | exit 0, 333 files, 2661 tests pass. Without the flag on Node 26, 564 tests fail (KF-011, recorded at `3ba32057`; not re-run at this close)                                                                      |
| 6 Full tests, srs-core | `npm run test:full --workspace=@mandarin/srs-core`                                                  | exit 0, 1 file, 16 tests pass                                                                                                                                                                                   |
| 7 Storybook            | `npm run test-storybook --workspace=@mandarin/frontend`                                             | exit 0, 69 files, 300 tests pass                                                                                                                                                                                |
| 7 Ledgers              | `npm run check:registry-stories`; `npm run check:module-boundaries`; `npm run check:page-inventory` | all exit 0                                                                                                                                                                                                      |
| 10 Backend type-check  | `npm run typecheck --workspace=@mandarin/backend`                                                   | exit 0                                                                                                                                                                                                          |
| 11 Frontend audit      | `npm run design-audit:foundation`; `npm run design-audit`; `.claude/skills/frontend-audit/SKILL.md` | PASS on the foundation rules (exit 0). The full design audit reads 278 errors and 410 warnings (the KF-006 repo-wide baseline). The findings are owner-accepted exceptions, listed under "Audit findings" below |
| 12 Backend audit       | `.claude/skills/backend-audit/SKILL.md`                                                             | PASS: 0 high findings. 2 medium and 5 low named under "Audit findings" below are owner-accepted exceptions                                                                                                      |
| 13 Docs, contracts, AC | `npm run check`                                                                                     | exit 0, 13 of 13 sub-gates pass (system map, doc links against the pinned baseline, design lint and parity, spine parity, class catalog, load, solar parity, content, closure, env template)                    |
| 13 System map          | `npm run generate:system-map`; `npm run check:system-map`                                           | generate exit 0; check PASS, `docs/README.md` and `docs/coverage.md` match their sources                                                                                                                        |
| 13 Epic close          | `npm run epic:close -- --check`                                                                     | exit 1. Findings on epics 37 to 50 are pre-existing (owner-ack lines missing on earlier `completed` flips; epic 40 gate 11), logged, not for this epic. Epic 51: see the re-run line below                      |
| 24 Screens             | `npm run e2e:screens --workspace=@mandarin/frontend`                                                | exit 0, 104 PASS, 0 FAIL (34 screen ids at 320, 360 and desktop, plus the bottom-bar check). Screenshots to `verification-artifacts/screens/` (gitignored, not committed)                                       |
| Integration            | `npm run test:integration --workspace=@mandarin/backend`                                            | exit 0, 65 files, 552 tests pass, on the local test database after the owner's migration (the three migrations applied). See the open item on the database target                                               |

**Audit findings (gates 11 and 12).** Both audits pass their hard rules. The findings below are owner-accepted exceptions: the owner's close instruction was to log each issue here and resolve it in a later epic.

Gate 11, frontend:

- `apps/frontend/src/features/session/components/WriteSteps.css` sets `--canvas-size: 160px` and `border: 1px dashed`. This is AC 7, deferred by the owner.
- Magic pixel sizes the audit does not flag, to decide later whether they are deliberate: `SessionRunView.tsx:54` (120px skeleton), `WordSheet.tsx:48` (120px and 14px skeleton), `apps/frontend/src/pages/dashboard/DashboardPage.tsx:45-47` (88px, 180px and 120px skeletons).
- `.github/page-inventory.json` has no `states[]` on its 30 entries (medium, advisory).
- No `docs/design.md` for `apps/frontend/src/features/focus`, `features/session` or `features/today`. The `session` and `session-run` rows in `docs/coverage.md` already say "undocumented" at HEAD (pre-existing, not fixed here).
- `apps/frontend/src/features/session/components/RunFrame.css:7` (`.run-frame > .page-stack`) is a dead selector (the design audit warns).
- `apps/frontend/src/features/session/hooks/useSessionRun.ts` is 305 lines (advisory).

Gate 12, backend (0 high, 2 medium, 5 low named here; see the note below):

- Medium: `apps/backend/src/modules/assistant/services/DailyStepListService.ts:11` imports `ReviewRepository` through the review module barrel (`../../review/index.js`). This is the existing convention; follow-up.
- Medium: `apps/backend/src/modules/review/nest/handwriting-nest.controller.ts` no longer guards `POST /v1/study/handwriting/rate` with `RequireToneGateGuard`. This is the owner's decision (see "Writing save without a tone check" in Decisions): BM-3 closes only the track study queues. The audit could not verify against the BM-3 text, so the owner decision is the citation.
- Low, fixed at this close: `.claude/rules/backend-error-messages.md` said `{ error, code }`. The envelope written by `apps/backend/src/nest/exception.filter.ts` is `{ code, message }`. The rule and its examples now say `message`.
- Low, fixed at this close: the `apps/backend/README.md` row for `GET /v1/assistant/daily-steps` omitted `newWordsLeft`, `dueTomorrow` and `daysSinceLastReview`. The row now lists them.
- Low: `newWordsLeft` has no upper bound in `apps/backend/src/modules/session-run/types/session-run.ts:69` (it checks integer and at least 0 only).
- Low: `POST /v1/study/handwriting/rate` has no OpenAPI path and no README row (pre-existing).
- Low: rate limiting on `PUT` and `DELETE /v1/session/run` is not verified. `apps/backend/src/nest/rate-limit.config.ts` names no session-run route.
- Note: the audit brief recorded 7 low findings; the five above are the ones it named. The other two are not in the brief and are not listed here.

**Surface table (re-opened by name at this close).**

| Surface                                                          | Outcome                                                                                                                                                                                                                                                                                                           |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/architecture.md`                                           | changed: module count 34 to 35 (measured: 35 folders under `apps/backend/src/modules/`); `session-run` added; `pages/session/` (`SessionPage`) bullet corrected for `/session`; Today and Session feature bullets added. The Zustand/Context line is noted in the open items                                      |
| `README.md`                                                      | verified current. It has no `rebuiltIn` claim for `today-everyday`; the root README describes the tabs and state pattern correctly and its integration paragraph (Neon test branch) matches the open item on the database target                                                                                  |
| `apps/backend/README.md`                                         | changed: six epic 51 endpoint rows added; the `DELETE /v1/session/run` row had a stray empty table cell (removed); the daily-steps row now lists its full response fields                                                                                                                                         |
| `apps/frontend/README.md`                                        | verified current: `ReviewPage` is described for the `type`/`filter` review; the Today and Session features are not described there (not a false claim)                                                                                                                                                            |
| `docs/knowledge-base/`                                           | verified current; no epic 51 practice was extracted at this close (the owner did not ask for one)                                                                                                                                                                                                                 |
| `docs/guides/`                                                   | `docs/guides/setup/frontend-development.md` changed: the `/session` route excerpt renders `SessionPage` (was `ReviewPage`); `docs/guides/testing/known-failures.md` changed: KF-011 added for the Node 26 `localStorage` failure, with the flag that clears it. Other guides touched by the epic verified current |
| `docs/coverage.md`                                               | regenerated; no diff. Rows for `session` (features) and `session-run` (backend) still say "undocumented" (true at HEAD); not fixed here                                                                                                                                                                           |
| `docs/README.md`                                                 | regenerated from the front matter. The epic 51 row follows the planning file's `status`                                                                                                                                                                                                                           |
| Epic README and story docs (`docs/epics/epic-51/`)               | changed: README (status, commits, AC reasons, verification, decisions, design note, the "moved up" row); story 51-3 front matter kept at `completed` (the earlier `active` edit was reverted); story 51-9 header counts measured; story 51-10 test counts re-measured                                             |
| `.claude/rules/backend-error-messages.md`                        | changed: the error envelope is `{ code, message }` (see the gate 12 note above)                                                                                                                                                                                                                                   |
| `docs/planning/epics-50-58.md`                                   | verified current: the epic 51 screen-map row lists the 26 ids the screen check covers; the carried-from-epic-50 item (raise `EPIC` to 51) is done. Its "51 may split" line is conditional and was decided as no split (question 4)                                                                                |
| `docs/planning/epics/epic-51.md`                                 | changed under the owner's close decision: `epic-status`, `status` and `last-verified` set to `completed-with-gaps` and `2026-12-28`. The binding AC text is unchanged                                                                                                                                             |
| Receiving epics 52 to 58 (`docs/planning/epics/`, `docs/epics/`) | absent: the files for epics 52 to 58 do not exist. Deferrals stay in the Deferrals section above and in the roadmap; the receiving epic files must carry them when created (open item)                                                                                                                            |

**Truth-check results (measured at this close).** Endpoints: the three route constants exist in `packages/shared-constants/src/index.js` (`preferencesFocus` `/v1/preferences/focus`, `assistantDailyStepList` `/v1/assistant/daily-steps`, `sessionRun` `/v1/session/run`). The controllers declare `GET` and `PUT` on `v1/preferences/focus`, `GET` on `v1/assistant/daily-steps`, and `GET`, `PUT` and `DELETE` on `v1/session/run`. The OpenAPI spec has 88 path keys. Names: `Sheet` (`shared/components`), `useWordLookup`, `useSaveWord`, `useAudioItemPlayback`, `usePitchCapture`, `CharacterStrokePlayer`, `TraceOverlay`, `SentenceDisplay`, `ratingOutbox` (`features/review/services/ratingOutbox.ts`), `SessionPage` and `SessionRunView` exist under `apps/frontend/src`. Counts: 35 backend module folders and 32 frontend feature folders. Data source: the daily step list reads `ReviewRepository` and `DailyPlanWordPoolRepository` (both Prisma-backed); the `session-run` repository uses `prisma.sessionRun`; a guest gets the empty list. The epic 51 features use no Zustand, Context or reducer. Links and dates: `check:doc-links` passes at its pinned baseline; the touched docs are dated 2026-12-28.

**Epic close re-run.** `npm run epic:close -- --check` after the close edits: 12 findings, all on epics 37 to 50 (pre-existing, logged). Epic 51 has no finding; its gate 11 and gate 12 rows now record PASS.

**Open items at close (logged for a later epic; none reworded or resolved here).**

1. AC 7: `WriteSteps.css` literals, deferred by the owner. The roadmap close rule says no Must is open; this is the owner's recorded exception.
2. Integration database: the migrate output named the database `neondb`. The owner confirms that `TEST_DATABASE_URL` targets the disposable Neon test branch and not a hosted database used for development or production. Not checked by reading env files.
3. Magic pixel sizes listed under gate 11 (decide whether deliberate).
4. `page-inventory.json` `states[]` missing on 30 entries (medium, advisory).
5. Feature design docs missing for `features/focus`, `features/session`, `features/today`.
6. Dead `.page-stack` selector in `RunFrame.css`; `useSessionRun.ts` at 305 lines (advisory).
7. `DailyStepListService.ts:11` imports through the review barrel (existing convention).
8. The handwriting rate guard change (owner decision; cited).
9. `newWordsLeft` has no upper bound (`session-run.ts:69`).
10. `POST /v1/study/handwriting/rate` has no OpenAPI path or README row (pre-existing).
11. Rate limiting on `PUT` and `DELETE /v1/session/run` is not verified.
12. `docs/coverage.md` rows for `session` and `session-run` say "undocumented" (pre-existing, true at HEAD).
13. `apps/backend/src/shared/docs/openapi.yaml` header says "27 backend modules"; there are 35 folders. The header text is pinned by tests; change it in a later epic.
14. `docs/templates/epic-readme-template.md` has no "Data the wireframe shows" section, which this epic README has. A structural template change, for the owner to decide.
15. Receiving epics 52 to 58 have no files. Each carry-forward (Deferrals above and the roadmap) must be written into the receiving epic's own file when it is created.
16. KF-011 (Node 26 `localStorage`): the root cause is not verified in depth; the note stays, and the flag clears it.
17. Story front matter: stories 51-1, 51-2 and 51-4 to 51-10 read `status: active` while their `**Status:**` marker says `completed`. Story 51-3 is `completed`. The HEAD convention is kept; the owner decides the convention.
18. `docs/architecture.md` line 198 says "no shared Context/reducer providers (retired)"; line 101 says auth uses a React Context. Reconcile in a later epic.
19. The `screens.e2e.mjs` run writes to `verification-artifacts/screens/`, which is gitignored; the close commit does not include those files.

## Decisions

### Owner questions (decided)

The owner answered each question. Each answer is the decision of record; the story docs follow it.

1. **Server-side persistence for resume.**
   Decided: yes, one session row per user, created in 51-9.
2. **Where focus is stored.**
   Decided: a user column for a signed-in learner; a guest value in local storage.
3. **The rule behind "About N minutes".**
   Decided: fixed minutes per step, summed. The total is not rounded to 5.
4. **Whether to split 51.** The work is 26 screens and a migration.
   Decided: no split; epic 51 stays one epic.
5. **When `today-back` shows.**
   Decided: with no activity for 3 days or more.
6. **What a learner with nothing due and no run sees.**
   Decided: the `today-done` card; no run counts are shown.
7. **The "Speaking this week" minutes** are epic 56.
   Decided: ship the "Practise speaking" button now; the minutes card waits for epic 56.
8. **The write step outside the writing subset.**
   Decided: skip the write step when no due character is in the writing subset.
9. **The miss tip.** No content source exists.
   Decided: keep the tip in 51-6 as a static string; a content source is named later.
   Revised 2026-12-28: one short fixed tip per tone, chosen by the word's tones (`missTip`); still no content source.
10. **HSK shortcuts before epic 55.** Writing, Mock exam and Words left link to the existing pages until 55 rebuilds them.
    Decided: show the shortcuts on `today-hsk`, linked to the existing pages; classed as a later-epic-55 difference.
11. **Close target on `session-new`.** The wireframe sends Close to `hsk-resume`, an epic 55 screen.
    Decided: until epic 55 ships, Close goes to `today-everyday`; classed as a later-epic-55 difference.

### Differences from the wireframe

What will still differ when the epic is done, classed per
[`docs/planning/epics-50-58.md`](../../planning/epics-50-58.md#differences-from-the-wireframe). Anything else in
these 26 screens is in scope and must match. The miss tip is not listed: it is kept in scope (51-6) as fixed wording per tone (question 9).

| Screen                                     | Difference                                                                                         | Class                        |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------- | ---------------------------- |
| `today-everyday`                           | no "Speaking this week" minutes                                                                    | Later epic 56                |
| `today-hsk`                                | "HSK shortcuts" link to the existing pages                                                         | Later epic 55                |
| `session-new`                              | Close goes to everyday Today, not `hsk-resume`                                                     | Later epic 55                |
| `session-answer`, `session-new-answer`     | "Report" is drawn disabled (no feedback page yet)                                                  | Later epic 57                |
| `session-summary`                          | "Save by creating an account" is drawn for guests only                                             | Later epic 52                |
| Menu                                       | no Feedback entry                                                                                  | Later epic 57                |
| `session-read`, `session-read-rated`       | the passage is the first library passage                                                           | Later epic 54                |
| `session-read`, `session-read-rated`       | "Show meaning" shows the sentence pinyin (no translation in the data)                              | Later epic 54                |
| `session-read`, `session-read-rated`       | the shared reader's word buttons are under 44px                                                    | Later epic 54                |
| `session-write`, `session-write-result`    | only the writing subset is written, so the frame's 茶 is skipped; Check waits for the stroke data  | Later epic 55                |
| `/` (Today)                                | "Study setup" links stay below Today                                                               | Later epic 52                |
| Today, run                                 | the card and the run take at most 20 due words; "Start small" takes 8; a guest run takes 5         | Owner-confirmed (2026-12-28) |
| `session-summary`, `today-done`            | "moved up" counts studied words rated Good or Easy; the done line is kept on this device only      | Owner-accepted (2026-12-28)  |
| Run, everyday focus                        | no write step, so the frames read "of 3"; the wireframe draws four steps, which is the HSK run     | Owner-accepted (2026-12-28)  |
| `session-miss`                             | the tip changes with the word's tones; the frame's sentence is the one for a 3rd then neutral tone | Owner-accepted (2026-12-28)  |
| `session-miss`, `session-read`, word sheet | "Audio is unavailable right now." shows when a Play button can make no sound; no frame draws it    | Owner-accepted (2026-12-28)  |
| `session-read`                             | "The passage could not load." replaces the passage on a failed load; no frame draws it             | Owner-accepted (2026-12-28)  |
| `session-summary`                          | no "Next review" line for a guest, or when nothing is due tomorrow                                 | Owner-accepted (2026-12-28)  |
| `today-resume`                             | a run left from an earlier day is not offered again                                                | Owner-accepted (2026-12-28)  |

The per-step minutes (`review_due` 8, `new_words` 4, story 51-2) are confirmed by the owner and kept. They replace
nothing and are not a wireframe difference, so they have no row here.

One spine issue: the `Alert` action button is under 44px (coji831/spine#16); Today's error notice passes a full-size
`Button` as the alert's content until it is fixed.

### Run order (2026-12-28)

The run reviews every word (due, then new) once, then reads once, writes the due characters (HSK focus only), and
asks for one sentence. The saved run keeps its words (`SessionRun.state`), so a resume shows the same ones. A new
account is offered new words from its first day (the daily plan's own cold-start rule is unchanged).

### Writing save without a tone check (fixed 2026-12-28)

`POST /v1/study/handwriting/rate` required a passed tone check, so a learner without one lost each writing result while
the screen read "Saved". The requirement is removed: BM-3 (story 29-4) closes only the track study queues. Sign-in, the
admin refusal and the writing release flag stay. The outbox still reads "Saved" after any other permanent refusal.
The same screen reads "1 strokes".

### Close decisions (owner, 2026-12-28)

The owner said: commit allowed, close this epic now, and log any blocker or issue in this doc for a later epic. Each
decision below is the owner's. None rewords a binding acceptance criterion.

- **Epic status: `completed-with-gaps`.** AC 7 is unmet and deferred with the owner's acceptance. The README `**Status:**`
  and front matter, the epic file's `epic-status` and `status`, and `last-verified` are set to `completed-with-gaps` and
  `2026-12-28`. The owner's close instruction is the acknowledgement that the binding file's `status` and
  `last-verified` fields change; the rule allows only the `epic-status` flip without one, so this record comes first.
- **Design note:** approved at the User Preview Gate, 2026-12-28. The approved text is the section above.
- **Owner-accepted differences, 2026-12-28:** "Audio is unavailable right now." (`session-miss`, `session-read`, word
  sheet) and "The passage could not load." (`session-read`) are accepted. The "moved up" row (`session-summary`,
  `today-done`; counts studied words rated Good or Easy) is accepted. None of the three is open any more.
- **AC 7 (no hardcoded values): unmet, deferred to a later epic.** `apps/frontend/src/features/session/components/WriteSteps.css`
  sets `--canvas-size: 160px` and `border: 1px dashed`. The owner accepted the deferral. AC 7 stays `[ ]`.
- **AC 2 (Run) and AC 9 (screens) stay `[ ]`.** The everyday run reads "of 3" (owner-accepted), which is not a frame match.
  AC 9 no longer waits on the "moved up" row.
- **Integration database:** the owner asked for the local test database to be migrated (three migrations applied) and
  `test:integration` run; it passed (65 files, 552 tests). OPEN: the migrate output named the database `neondb`. The
  owner confirms that `TEST_DATABASE_URL` targets the disposable Neon test branch (per the root README), not a hosted
  database used for development or production. Not checked by reading env files.
- **Writing save without a tone check:** stays as decided above. The gate 12 medium finding on
  `handwriting-nest.controller.ts:82` cites this decision.

## Design note (UI epics only)

**Approved at the User Preview Gate by the owner, 2026-12-28.** Placement follows the wireframe, which overrides the architect's
first pass.

**Tier per surface:** Today plan card = preview; session = detail; word sheet = peek.

**Component set per surface** (spine export or repo component):

| Surface       | Components                                                                                                      |
| ------------- | --------------------------------------------------------------------------------------------------------------- |
| Today (`/`)   | focus toggle: `Button` `control` / `control-active`; plan card; Start: `Button` `primary`; Try again: `primary` |
| Session frame | `Button` `secondary` Close; "Step n of 4"; `Progress`                                                           |
| Answer        | Again, Good, Easy: `Button` `secondary`; Show answer: `primary`                                                 |
| Read          | reader `SentenceDisplay` tokens; `useAudioItemPlayback` for Play; "Show meaning" disclosure                     |
| Write         | `CharacterStrokePlayer` with `TraceOverlay`; "Show strokes" reveals the guide; Clear, Check                     |
| Sentence      | `Input`; `usePitchCapture` for Record and Play mine, no scoring                                                 |
| Word sheet    | repo `Sheet`; `useWordLookup`, `useSaveWord`; Play and Save both `secondary`                                    |

The repo `Sheet` (`apps/frontend/src/shared/components/Sheet/Sheet.tsx`) is repo-owned, not spine; the owner confirms
this placement. Every component named above was checked to exist in `apps/frontend/src`.

**State list per control** (spine sets, as the UI/UX pass recorded them; each is re-checked against the spine contract
at build): Button: default, hover, focus, pressed, disabled, loading. Input: default, hover, focus, disabled, error.
Progress: default, hover, focus, pressed, disabled, loading, empty, error, success. Alert and Skeleton are not
interactive; the screen-level states carry their state. Each story's "Screens" table lists the rows that apply to a
screen; a row that does not apply carries its reason. The owner confirms the loading, empty and error rows.

**Screen-level states:** loading (`today-loading`), error (`today-error`, `session-savefail`), offline
(`today-offline`), resume (`today-resume`), expired (`session-expired`), empty (`today-done`). No guest state is here;
guest states are epic 52.
