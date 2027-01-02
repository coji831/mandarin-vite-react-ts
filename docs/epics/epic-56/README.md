---
purpose: "Epic 56 plan pack: speaking hub, short phrase prompts with record and replay, speaking log, weekly target and Hear and Say counts"
status: completed
last-verified: 2027-01-02
type: planning
---

# Epic 56: Speaking

**Status:** completed

## Goal

A learner practises speaking against a weekly target, and what they hear and say counts in Progress. Today `/speak` is
the epic 31 shadowing page, the epic 37 prompt is a 15-minute timer, and Progress reads "Hear and Say not counted yet".

## Scope

**In:** the 7 frames of the binding epic text (`speak` `speak-guest` `speak-prompt` `speak-nomic` `speak-later`
`speak-log` `speak-saved`); eight short phrase prompts; record and replay on the device; logging minutes; a weekly
target of 60 minutes; tutor links; per-word Hear and Say records; the Today speaking card; the Progress Hear and Say
lines.

**Out:** audio drills; a prompt timer; scoring or upload of a recording; embedded video or calendar; removing the
epic 31 shadowing code (57).

**Screens owned:** the 7 frames above. **Screens affected:** `today-everyday` (card), `progress` (two lines),
`/settings` speaking-target control (minimum becomes 60).

## Seam contracts

- `GET /v1/speaking/status`, `POST /v1/speaking/log`, `PUT /v1/speaking/target` (`ROUTE_PATTERNS.speakingStatus`,
  `speakingLog`, `speakingTarget`) — existing, module `apps/backend/src/modules/speaking-guardrail/`. Auth required;
  the two writes also refuse an admin (`DenyAdminStudyWriteGuard`). 56-1 removes the release-flag gate. A log is
  idempotent on `(userId, clientLogId)` and takes 1 to 240 whole minutes for `prompt` and `external`.
- `POST /v1/speaking/words` (`ROUTE_PATTERNS.speakingWords`, new in 56-2) — body `{ promptId, action: "heard" |
"said" }`; `RequireAuthGuard` and `DenyAdminStudyWriteGuard`, no release flag; the server derives the word ids from
  the prompt, keeps the first time per word and action, and skips ids missing from the database. Read by 56-5.
- `SpeakingWordRecord` (new table, additive migration): `userId`, `wordId`, `heardAt?`, `saidAt?`, timestamps,
  `@@id([userId, wordId])`, cascade from `User` and `Word`. No expiry.
- `SPEAKING_PHRASE_PROMPTS` in `packages/shared-constants/src/speaking-guardrail.js` (new in 56-2):
  `{ id, title, hanzi, pinyin, english, minutes: 5, wordIds }`. Read by the hub, the prompt screen and the server.
- `ProgressSummary.words.hear` and `.say` become numbers (`packages/shared-types/src/progress.ts`), from
  `GET /v1/progress/summary` (56-3).
- Weekly target: `SPEAKING_TARGET_FLOOR_MINUTES` = 60 (default and minimum), maximum 1200, stored in `SpeakingTarget`.

## Data

| Value                    | Source and storage                                                                                                                 | Guard, limit, expiry                                                         |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Week minutes (signed-in) | `GET /v1/speaking/status` `weekMinutes`, sum of `SpeakingLog` for the server's UTC ISO week                                        | Auth                                                                         |
| Week minutes (guest)     | `sessionStorage` key `speakingGuardrail.guestLogs`, filtered to the current ISO week                                               | Ends with the tab session; not carried into an account                       |
| Target                   | `status.targetMinutes` (`SpeakingTarget`, else 60); guest always 60                                                                | 60 to 1200                                                                   |
| A logged session         | `POST /v1/speaking/log` `{ clientLogId, sessionType, durationMinutes, completedAt }` into `SpeakingLog`; `promptId` is not written | 1 to 240 minutes; one `clientLogId` per sheet opening                        |
| Unsent log               | per-user `localStorage` queue `speakingGuardrail.pendingLogs.<userId>`                                                             | No expiry; a non-retryable rejection is dropped                              |
| Heard and said           | `SpeakingWordRecord`; unsent marks in a per-user `localStorage` queue, replayed on mount and on `online`                           | Signed-in only; a non-retryable rejection is dropped; time is server receipt |
| Next prompt              | device store of the last prompt finished with Done                                                                                 | Per device; an unknown id means the first prompt                             |
| Recording                | a blob in memory (`shared/hooks/usePitchCapture.ts`)                                                                               | Never sent or stored; gone on leaving the screen                             |
| Hear and Say counts      | `SpeakingWordRecord` rows with the time set, within `ProgressSummaryRepository.wordIds(level)`                                     | Signed-in only; level 1 or 2 as asked                                        |

## Prompts

All words are HSK 1 in the local database and in the seed, except 叔叔 and 阿姨 (HSK 4).

| Title           | Hanzi          | Pinyin                | English                | `wordIds`                               |
| --------------- | -------------- | --------------------- | ---------------------- | --------------------------------------- |
| Meet the family | 叔叔阿姨好！   | shūshu āyí hǎo        | Hello, uncle and aunt. | `w_02908` `w_02246` `w_00138`           |
| Thank a teacher | 谢谢老师！     | xièxie lǎoshī         | Thank you, teacher.    | `w_00410` `w_00209`                     |
| Ask a name      | 你叫什么名字？ | nǐ jiào shénme míngzi | What is your name?     | `w_00271` `w_00176` `w_00328` `w_00245` |
| Offer tea       | 请喝茶。       | qǐng hē chá           | Please have some tea.  | `w_00296` `w_00144` `w_00036`           |
| The weather     | 今天天气很热。 | jīntiān tiānqì hěn rè | It is very hot today.  | `w_00181` `w_00360` `w_00146` `w_00304` |
| Ask a price     | 这个多少钱？   | zhège duōshao qián    | How much is this?      | `w_11097` `w_00095` `w_00294`           |
| Say goodbye     | 明天见！       | míngtiān jiàn         | See you tomorrow.      | `w_00248` `w_00173`                     |
| Say who you are | 我是学生。     | wǒ shì xuésheng       | I am a student.        | `w_00380` `w_00337` `w_00419`           |

The next prompt is the one after the last Done on this device, wrapping; the first when none. Close and "Can't speak
now" do not advance.

## Reused from epic 37

- Backend status, log (idempotent on `clientLogId`) and target. Today a `prompt` log must be exactly 15 minutes
  (`nest/speaking-guardrail-validation.ts:50`); 56-1 changes that.
- `useLogSpeaking`, `useSpeakingStatus`, the guest log store and the pending-log queue in
  `apps/frontend/src/features/speaking-guardrail/`.
- `shared/hooks/usePitchCapture.ts` for record and replay; the `PitchRecorder` component is not used.
- The nudge UI is already unmounted: its only mount is `DashboardSections`, which no page renders. 56-5 deletes it.
  Nudge records and activity events stay for telemetry; pace stays target times weekday over 7.

## Stories

| #    | Story                                                                   | Depends on       | Status    | Commit                                                |
| ---- | ----------------------------------------------------------------------- | ---------------- | --------- | ----------------------------------------------------- |
| 56-1 | [Minutes rules](story-56-1-minutes-rules.md) (backend)                  | none             | completed | 354ae076f                                             |
| 56-2 | [Phrase prompts and heard/said](story-56-2-phrase-prompts.md) (backend) | none             | completed | 1074007e0                                             |
| 56-3 | [Progress counts Hear and Say](story-56-3-hear-say-counts.md) (backend) | 56-2             | completed | 94301f012                                             |
| 56-4 | [Speaking hub](story-56-4-speak-hub.md)                                 | 56-1, 56-2       | completed | 3f168906a, 7fc696ccd, 1ef560faf, a0e99068c            |
| 56-5 | [Prompt screen](story-56-5-prompt-screen.md)                            | 56-4             | completed | d3045e728, 7fc696ccd, 1ef560faf, a0e99068c, 812290145 |
| 56-6 | [Record, Mine and mic blocked](story-56-6-record-replay.md)             | 56-5             | completed | 2169fe9f9, 7fc696ccd                                  |
| 56-7 | [Today speaking card](story-56-7-today-card.md)                         | 56-1             | completed | b82535b7c                                             |
| 56-8 | [Progress Hear and Say lines](story-56-8-progress-lines.md)             | 56-3, 56-6, 56-7 | completed | 219fd6f6a                                             |

## Acceptance criteria

- [x] AC1: the hub shows this week's minutes against the target (60 by default); a guest sees device minutes against
      60, or "No speaking logged yet" (verify: `speak` and `speak-guest` in the screen check; 56-4 tests).
- [x] AC2: a prompt has Model, Record and Mine, and the recording stays on the device; with the microphone blocked,
      Model and Done remain; "Can't speak now" keeps the prompt and counts nothing (verify: 56-5 and 56-6 tests).
- [x] AC3: minutes are logged from Done or "Log time", with 5 suggested and changeable before Save (verify: 56-4 and
      56-5 tests; `speak-log`, `speak-saved`).
- [x] AC4: Progress counts Hear and Say per word within the HSK level, for signed-in learners (verify: 56-3 tests;
      `progress`).
- [x] AC5: Today, everyday focus, shows "Speaking this week: N of T minutes" (verify: `today-everyday`; 56-7 tests).
- [x] AC6: Speak has a title in every state, and `EPIC=56 npm run e2e:screens --workspace=@mandarin/frontend` has no
      Must or Should open.

## Deferrals

- Remove the epic 31 shadowing code (`features/speaking`, `POST /v1/speaking/attempts`) -> epic 57.
- Decide what happens to the Settings speaking-target control -> epic 57 (kept here, minimum 60).
- Remove the unused `DashboardSections` -> epic 57.
- Remove the `guardrail_nudges_enabled` flag key, which gates nothing after 56-1 -> epic 57.
- Account export includes `SpeakingWordRecord` -> epic 58.

Known limitations (not planned work): the speaking week is the server's UTC ISO week, while the Progress week starts on
local Monday; a mark replayed after being offline carries the replay time; audio drills are not built (owner).

### After the close: wireframe audit (2027-01-02)

The two limitations the code review carried to epic 57 are fixed, with one related sign-out fault:

- Minutes logged after the session expired, including after a reload, are queued under that learner and sent after they
  sign in. The signed-in user's id is kept in `localStorage` (`auth.sessionOwner`), removed on sign-out and ignored 7 days
  after the session was last live (sign-in, the 5-minute background check, or the moment it ended). On a shared device,
  a later guest's minutes wait for the previous learner within that time.
- An open log sheet closes with "Saved N minutes" once its queued entry is sent.
- A token refresh signs out only when the server refuses it (400, 401, 403), not on a network or server failure.

`npm run verify:pr` passed at `9b309275` (all 11 steps, run 2027-01-02). Not checked: a real microphone, a phone,
Safari, a screen reader.

The review of that fix (`91ca60ad`) rejected it: every signed-out page load renewed the stored id, so the 7 days never
ran out. Now only a live session renews it, and a lapsed id stays lapsed until the next sign-in.

Limitations accepted from that review (not planned work):

- A database failure during a token refresh still answers 401, so it signs the learner out. This predates the epic.
- Queued minutes are sent only once the Speak hub is visited.
- Heard and said marks made on an already expired session are still lost.
- A start with no network keeps the stored token but shows the signed-out screens until the page is reloaded.

## Launch preconditions

- **Migration (OPERATING):** the `SpeakingWordRecord` migration runs on deploy, in the pre-deploy
  `db:migrate:deploy` step (`docs/guides/operations/deployment.md`).

## Verification (at close)

Run 2027-01-02 on branch `epic-56-speaking` at `81229014`, before the close commit (documents only). `npm run env:doctor`
reported both databases local (`localhost:5434/app`, `localhost:5434/app_test`). Node v26.15.1 here; CI and production
use 24. Raw output is in `logs/epic56-close-*.log`.

| Gate                  | Command                                                                     | Result                                                              |
| --------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| 1 Format              | `npm run format:check`                                                      | PASS                                                                |
| 2 Lint                | `npm run lint`                                                              | PASS, exit 0                                                        |
| 3 CSS lint            | `npm run lint:css --workspace=@mandarin/frontend`                           | PASS, exit 0                                                        |
| 4 Type-check + build  | `npm run build`                                                             | PASS, exit 0                                                        |
| 6 Full tests          | `npm run test:full`                                                         | PASS: backend 3951, frontend 2847, srs-core 16 tests                |
| 7 Story tests         | `npm run test-storybook --workspace=@mandarin/frontend`                     | PASS, 79 files and 350 tests                                        |
| 7 Ledgers             | `check:registry-stories`, `check:module-boundaries`, `check:page-inventory` | PASS; page inventory 37 of 37 conform                               |
| 10 Backend type-check | `npm run typecheck --workspace=@mandarin/backend`                           | PASS, exit 0                                                        |
| 11 Frontend audit     | `frontend-audit` skill, frontend changes on the branch                      | PASS: 0 HIGH, 0 MEDIUM, 1 LOW. See Audit findings                   |
| 12 Backend audit      | `backend-audit` skill, backend changes on the branch                        | PASS: 0 HIGH, 0 MEDIUM, 0 LOW. See Audit findings                   |
| 13 Static gates       | `npm run check`                                                             | PASS, exit 0                                                        |
| 13 Page anatomy       | `npm run design-audit:foundation`                                           | PASS, exit 0                                                        |
| 21 Commit message     | `npm run check:commit-message`                                              | PASS on the branch commits; run again after the close commit        |
| 24 Screens            | `EPIC=56 npm run e2e:screens --workspace=@mandarin/frontend`                | PASS, no failure (`E2E_BASE_URL` on a Vite server of this checkout) |
| Extra: integration    | `npm run test:integration --workspace=@mandarin/backend -- --run`           | PASS, 77 files and 623 tests                                        |
| Extra: constants      | `npm test --workspace=@mandarin/shared-constants`                           | PASS, 108 tests                                                     |
| Extra: audit seed     | `npm run db:seed:audit --workspace=@mandarin/backend`                       | PASS, exit 0 (local database)                                       |

Not run: `npm run smoke` (passed at the story commits), `npm run verify:pr` (due before a push), `npm run design-audit`
(parked gate 9), Chromatic. CI has no run for this branch: nothing is pushed.

`npm run epic:close -- --check` reported 14 findings on epics 37 to 54 before this close. This close commit carries no
`Owner-ack:` line, so the check is expected to add one finding for `docs/planning/epics/epic-56.md` until the owner's
words are added to a commit body.

### Code review

| Round  | Result                                                                                                                                                                  |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| First  | REJECTED: the audit seed failed (high); a browser-voice error was silent and some docs still described the old `/speak` (medium); 6 low                                 |
| Second | REJECTED: a Save with an expired session dropped the minutes                                                                                                            |
| Third  | APPROVED at `81229014`                                                                                                                                                  |
| Fourth | REJECTED at `91ca60ad` (post-close fix): a signed-out page load renewed the stored session owner                                                                        |
| Fifth  | APPROVED at `9b309275`: 3 low nits, not fixed, including: a second stale tab can renew the session owner again; no test covers the `hadSessionRef.current = false` line |

### Real-app frame check (local database)

10 frames at 360 px and desktop matched, except the approved Progress lines and one defect (the log sheet after Done),
fixed in `1ef560fa` and checked again in the real app. The later saved-card change in `a0e99068` was checked on the real
app. The change in `81229014` ("Start prompt" on the saved card) is covered by unit tests only and was not run again on
the real app.

Not checked: server TTS audio, a real microphone, a phone, Safari.

### Audit findings

- **Frontend (PASS).** `apiClient` is called only in `services/speakingGuardrailService.ts`; no state is held under the
  changed `components/` folders; stores are in `stores/`; the new shared `FrameLayout` has its registry entry and story.
  LOW: the queued message stays on an open sheet after the entry is sent (listed under known limitations).
- **Backend (PASS).** The four speaking routes match `ROUTE_PATTERNS`; all require sign-in and the three writes refuse an
  admin; error bodies follow "Failed to {action} {resource}"; word ids come from the server's prompt list; the migration
  only adds a table.
- **Limits of the audit.** It read the branch diff; it did not repeat a browser walk or a story-to-page comparison (the
  frame check above is the record of the running app). The skill's `npx @google/design.md lint DESIGN.md` step does not
  run on Windows as written (the shim opens the file in an editor); `npm run design:lint`, inside `npm run check`,
  covers it.

### Surface table

| Surface                                           | Result                                                                                                                               |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `docs/architecture.md`                            | Verified current: the Speaking, Shadowing and pages entries follow the code                                                          |
| `README.md`                                       | Verified current (five tabs include Speak)                                                                                           |
| `apps/frontend/README.md`                         | Verified current (Speaking section)                                                                                                  |
| `apps/backend/README.md`                          | Updated: added the status, log, target and words routes                                                                              |
| `docs/knowledge-base/` and `docs/guides/`         | Updated `tts-audio-pipeline.md`: `started` against `playing`, and a voice error. No new article. `spine-usage.md` canary counts pass |
| `docs/coverage.md` and generated `docs/README.md` | Regenerated with `npm run generate:system-map`                                                                                       |
| Epic and story docs, close sections               | Updated: this record, story 56-4 (screen check route and the expired-session note)                                                   |
| `.claude/rules/`                                  | None changed by this epic                                                                                                            |
| `apps/frontend/src/features/README.md`            | Verified current (`speaking`, `speaking-guardrail`)                                                                                  |

## Differences from the wireframe

| Screen          | Difference                                                          | Standing                                        |
| --------------- | ------------------------------------------------------------------- | ----------------------------------------------- |
| `progress`      | "Hear {n}" and "Say {n}" in place of "Hear and Say not counted yet" | Approved by the owner, 2027-01-01               |
| Speaking frames | The hanzi and pinyin typeface differs from the frame                | Observed in the frame check; not owner-approved |
| Speaking frames | Gaps between cards are wider                                        | Observed in the frame check; not owner-approved |

The two observed differences are look, which the roadmap leaves to spine. `speak-nomic` follows its frame: the sentence
is not shown (owner approved it as drawn).

The roadmap's stop remains: the owner's review against the screens before the PR merges.

## Run approvals

Owner request, 2027-01-01: "Create branch epic-56-speaking from origin/main and start epic 56, commit allowed, stop
before PR. Follow the wireframe frames where the code differs. Run the code review before closing the epic, and check
every frame against the real app on the local database."

- Commit is allowed: one plan commit, then one commit per story, backend first.
- Plan and build proceed without a separate plan-review stop, because the owner directed the run through to just
  before the PR.
- The code review runs before the epic is closed; every frame is checked against the real app on the local database.
- Stop before the PR. No push.

## Decisions

Owner decisions and answers, all 2027-01-01. These are the acknowledgement for the amendments to
`docs/planning/epics/epic-56.md`.

- **Weekly target 60 minutes** (default and minimum), not the code's 120. Saved targets are kept as they are.
- **Prompts are short sentences** (hanzi, pinyin, English) of 5 minutes, as the frames; a small new set; no timer.
- **No audio drills** in this epic.
- **Heard** is recorded when Model is played, **said** when the learner presses Done.
- **Recordings stay on the device:** no upload, no score.
- **The new hub takes `/speak`.** Removing the old shadowing code is epic 57.
- **Tutor button** opens a sheet "Talk with a tutor" listing iTalki and Preply, each opening a new tab.
- **Progress shows "Hear {n}" and "Say {n}".** Approved difference from the `progress` frame (which reads "Hear and Say
  not counted yet"), signed off 2027-01-01.
- **Release flag:** remove the `guardrail_nudges_enabled` gate from the speaking status, log and target routes.
- **Approved copy for states with no frame:**
  - load error: "Your speaking time could not be loaded." and "Try again"
  - offline: "You are offline. Your speaking time loads when you are back online."
  - queued save: "Could not save right now. Your minutes are kept and will be sent later."
  - rejected save: "Could not save these minutes. They were not kept."
  - invalid minutes: "Enter a whole number from 1 to 240 minutes."
  - audio failure: "The model audio could not be played."
  - Record reads "Stop" while recording.
- **Mic-blocked screen** is drawn as the frame, with no extra sentence.
- **Data model (plan, 2027-01-01):** one `SpeakingWordRecord` row per learner and word, chosen over append-only events
  and over new `SrsCardState` dimensions, which would put speaking rows into the due queues.

Owner decisions and answers, 2027-01-02:

- **Saved card:** "Match the frame". After Done and Save the hub keeps the finished prompt beside "Saved N minutes", as
  `speak-saved` draws it (AC text in [story 56-5](story-56-5-prompt-screen.md)).
- **First code review:** fix everything listed before a second review.
- **Second code review:** fix the expired-session bug and the nits, then review a third time.

## Plan checks (2027-01-01)

- **Samples:** `npm run env:doctor` reported `localhost:5434/app` and `app_test` (local). All 24 prompt word ids exist in
  the local `app` database with the HSK levels above. Local `SpeakingTarget` has 0 rows and `SpeakingLog` 0 rows, so no
  saved target was sampled. The local `guardrail_nudges_enabled` row is on; its code default is off.
- **Frame against text:** `speak` has one tutor button (a sheet, decided above); `progress` differs (decided above);
  `speak-nomic` shows the title, the message, Model and Done only, so the sentence itself is not on screen;
  `speak-guest` has no "Log time" and no tutor card, so a guest has neither.
- **Story order:** the hub frames contain the prompt card, so 56-4 draws it with the first prompt and 56-5 makes it
  follow the next-prompt rule. Between those commits "Start prompt" opens the old timed prompt.
- **Effect on Progress:** "Meet the family" has two HSK 4 words, so at level 1 or 2 only 好 of that prompt counts.
- **Second reader:** not run at plan time.

## Design note (UI epics only)

Existing components only: shared `Button`, `PageShell`, `PageHeader`, `PageStack`, `Sheet`, and `FrameLayout`
(`TitleWithBack`, `ButtonRow`, `CentredWords`); spine `Box`, `Input`, `Alert`, `Skeleton`, `TextLink`. `FrameLayout`
has no `.github/component-registry.json` entry and no story; 56-5 adds both. Names are checked against the spine MCP at
build.

**Archetypes:** `/speak` becomes `overview` (expanded desktop rail; this settles the carried question from epic 50).
`/speak/prompt` stays `detail` and draws its own Close beside the title (`ownExit: true`).

**Surfaces and states** (spine default, hover, focus-visible and active apply to every control):

| State                  | Hub `/speak`                                                  | Log sheet                               | Prompt `/speak/prompt`                               |
| ---------------------- | ------------------------------------------------------------- | --------------------------------------- | ---------------------------------------------------- |
| Signed-in, data        | "This week: N of T minutes", Log time, prompt card, tutor     | 5 suggested, Save                       | sentence, Model, Record, Mine, Can't speak now, Done |
| New learner            | "This week: 0 of 60 minutes", first prompt                    | same                                    | first prompt; Mine disabled                          |
| Guest, empty           | "No speaking logged yet", prompt card                         | saves to the device                     | same; no word marks sent                             |
| Guest, with minutes    | "This week: N of 60 minutes", prompt card                     | saves to the device                     | same                                                 |
| Loading                | title and `Skeleton`                                          | Save loading                            | title while sign-in state resolves                   |
| Load error             | approved load-error copy, Try again, prompt card              | n/a                                     | n/a (prompts are constants)                          |
| Offline                | approved offline copy, prompt card                            | queued copy; Save stays disabled        | Done works; marks and logs queue                     |
| Save rejected          | n/a                                                           | rejected copy                           | n/a                                                  |
| Invalid input          | n/a                                                           | invalid copy, no request                | n/a                                                  |
| Saved                  | "Saved N minutes" (`role="status"`) instead of the tutor card | closes                                  | n/a                                                  |
| Audio failure          | n/a                                                           | n/a                                     | approved audio copy; no "heard" mark                 |
| Recording              | n/a                                                           | n/a                                     | Record reads "Stop"; Mine disabled until a take      |
| Mic blocked            | n/a                                                           | n/a                                     | `speak-nomic`: message, Model, Done                  |
| Later                  | `speak-later`: message, Back to Speak, Read something         | n/a                                     | reached by "Can't speak now"                         |
| Stale saved data       | last week's guest entries do not count                        | old queued 15-minute entries still send | unknown stored prompt id means the first prompt      |
| Not found, nothing due | not applicable: no id in the address and nothing is due       | n/a                                     | n/a                                                  |

---

Back to the roadmap: [Epics 50–58](../../planning/epics-50-58.md)
