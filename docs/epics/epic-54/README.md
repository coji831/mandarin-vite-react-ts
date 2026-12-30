---
status: completed-with-gaps
last-verified: 2026-12-30
type: epic
---

# Epic 54: Reading

**Status:** completed-with-gaps

## Goal

A learner reads a short real-life text, taps any word for its meaning, hears it and saves it. Today there are six
four-sentence passages with no translation, under a screen built around generation, bookmarks and readiness panels.

## Scope

**In:** the 20 screens below; 12 new HSK 1-2 texts and translations for all 18; the read step of the daily run;
taking the reader off the old word popover; removing the "Made for you" page.

**Out:** HSK goal -> 55; "Report" -> 57; removing the shared hub sheet -> 57; library pages -> 57; word-level audio
highlight (no timing data).

Screens owned: `read` `read-guest` `read-empty` `read-loading` `read-error` `reader` `reader-loading` `reader-error`
`typing` `word-ni` `word-xihuan` `word-he` `word-cha` `word-ma` `char-ni` `char-xihuan` `char-he` `char-cha`
`char-ma` `char-nosave`. Screens affected: `session-read`, `session-read-rated`, `session-word-*`, `today-*`, `progress`.

## Seam contracts

- `GET /v1/readers/passages?hskLevel=` (guest or signed in) -> each item adds `knownShare: number | null` (share of
  Hanzi word tokens the caller knows, by `knownWords.ts`; `null` for a guest) and `completed: boolean`. Curated texts
  only (`generatedById` is null).
- `GET /v1/readers/passages/:id` -> each sentence adds `translation: string | null`.
- `Passage.content.sentences[].translation` — stored in the existing JSON column; no migration.
- `DailyStepKind` adds `"read"` (`packages/shared-types`). Word counts in Today and the run sum only
  `review_due` and `new_words`.
- Reading level: a device setting, HSK 1 by default; epic 55's goal may set its default.
- Sheets: the reader uses `WordSheet` (epic 51) and adds a character sheet; epic 57 reuses both.

## Stories

| #    | Story                           | Status    | Commit                       |
| ---- | ------------------------------- | --------- | ---------------------------- |
| 54-1 | Reading texts with translations | completed | 5aad419e                     |
| 54-2 | Read list                       | completed | c0d102b0, 0dcf13f5, 48638c33 |
| 54-3 | Reader                          | completed | d635aab1                     |
| 54-4 | Word and character sheets       | completed | f8412cd2, 4d7c50ab           |
| 54-5 | Pinyin typing                   | completed | c5ee1994                     |
| 54-6 | Read step in the daily run      | completed | 60fc99d5                     |
| 54-7 | Screen check                    | completed | d3fcec20, 8137ff24           |

## Acceptance criteria

- [ ] A guest and a signed-in learner open a text, tap a word, hear it and finish the text on a phone. (Deferred: see Deferrals.)
- [x] Every sentence of all 18 texts has a translation; the owner has read the 12 new texts.
- [x] A finished text counts in Progress and drops the read step for the day.
- [x] `EPIC=54 npm run e2e:screens --workspace=@mandarin/frontend` passes and every frame is laid over the build.

## Deferrals

- "Report" on the word sheet -> 57 (its screen).
- Removing the lexical hub sheet and its invalid `animation` (`HubSheet.css:15`) -> 57: library, grammar, radical and
  review screens still open it.
- Word-level highlight while audio plays -> not scheduled (no timing data).
- AC 1 (phone walk: hear a word and finish a text, guest and signed-in) -> not verified at this close. The screen check
  (`e2e:screens`, 320 / 360 px and desktop) stubs the API and checks frames, tabs, reachability and a keyboard walk. It
  does not play audio, does not finish a text, and was not walked on a real phone. Owner to walk it on a phone, or open
  a follow-up.
- Gate 21 (commit message) is red on three commit subjects of this branch: 34a5226 (75 characters), e1f25f5 (78),
  ae21b91 (75); the limit is 72. Not fixed: the brief forbids amending, and rewording needs a history rewrite. Owner to
  accept the exception or reword at merge. Gate 21 passes on the base commit ad534651.
- Audit gates 11 (frontend audit skill) and 12 (backend audit skill) were not run at this close. Owner to run them, or
  accept them as not run.

## Launch preconditions

- **Seed the texts (OPERATING):** the owner runs the content seed against production after the merge; until then
  production shows the old six with no translation.

## Differences from the wireframe

| Screen                | Difference                                                                      | Class | Where       |
| --------------------- | ------------------------------------------------------------------------------- | ----- | ----------- |
| `reader`              | the playing sentence is highlighted, not the single word                        | won't | owner, 54   |
| `char-ni`, `char-cha` | every radical part links to `/library/radicals` (the frames link only 口)       | won't | owner, 54-4 |
| `word-xihuan`         | one "Character X" button per Hanzi, so 欢 has one too (the frame shows 喜 only) | won't | owner, 54-4 |

## Build log

- 2026-12-30: Story 54-5 (pinyin typing) is committed as c5ee1994 "feat(epic-54): pinyin typing practice". The working tree is clean.
- 2026-12-30: The 54-5 frontend-engineer subagent reported "completed" but its final report was missing for a time; it was waiting on its own background work. Treated as a stalled subagent. It reported later, after the owner asked for a check. Its commit is c5ee1994.
- 2026-12-30: Cause of the 54-5 stall: the 54-5 frontend-engineer subagent stalled on a shell command that ran `find /` with `-path "*@coji831/spine-react*" -name package.json -maxdepth 8` (a whole-disk search) plus a grep, to locate the spine-react package and TextInput usage. The owner stopped that command by hand. The subagent then delivered its final report. Its commit c5ee1994 is on the branch.
- 2026-12-30: The 54-5 story doc's Commits line is set to c5ee1994.
- 2026-12-30: The owner paused the build after 54-5, then allowed all stories to commit. Story 54-6 is committed as 60fc99d5 "feat(epic-54): read step in the daily run"; 54-7 as d3fcec20 "feat(epic-54): screen check for the reading screens" and 8137ff24 "feat(epic-54): reachability and keyboard walk in the screen check".
- 2026-12-30: A wireframe audit of b9916feb found the build not ready to merge. Fixed with the owner's approval:
  typing words in clean-Hanzi mode, the radical part of a character, the guest sign-in line, the missing and
  offline text states, the reader, typing and list layouts, four lint errors, three `check` gates and a flaky test.
  The three gates were not failing on `main`.
- 2026-12-30: Lesson: subagents must not run whole-disk searches; locate packages with the repo's node_modules paths only.
- 2026-12-30: Close run at HEAD `1d92de17`. The Tier 2 record is in Verification. Status `completed-with-gaps`: AC 2, 3 and 4 ticked; AC 1 deferred, with the gate 21, audit and integration notes in Deferrals.

## Verification (at close)

All rows ran on `node -v` v26.15.1 (`engines` is `>=24`), HEAD `1d92de17`, on the local container `pinyinpal-audit-db`
(disposable `pinyinpal_test`) for integration.

| Gate                  | Command                                                                                                             | Result                                                                                                                                                                                                                            |
| --------------------- | ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 Format              | `npm run format:check`                                                                                              | PASS (exit 0)                                                                                                                                                                                                                     |
| 2 Lint                | `npm run lint`                                                                                                      | PASS (exit 0)                                                                                                                                                                                                                     |
| 3 CSS lint            | `npm run lint:css --workspace=@mandarin/frontend`                                                                   | PASS (exit 0)                                                                                                                                                                                                                     |
| 4 Build               | `npm run build`                                                                                                     | PASS (exit 0)                                                                                                                                                                                                                     |
| 10 Backend type-check | `npm run typecheck --workspace=@mandarin/backend`                                                                   | PASS (exit 0)                                                                                                                                                                                                                     |
| 21 Commit message     | `npm run check:commit-message`                                                                                      | FAIL: three subjects over 72 characters (34a5226, e1f25f5, ae21b91). Passes on the base commit ad534651, so branch-introduced. Owner decision (see Deferrals).                                                                    |
| 6 Full tests          | `npm run test:full`                                                                                                 | PASS (exit 0); no Node 26 `localStorage` failure reproduced (KF-011 not hit here)                                                                                                                                                 |
| 6 Integration         | `npm run test:integration --workspace=@mandarin/backend` (`TEST_DATABASE_URL`, `DATABASE_URL` set to the container) | 571 of 572 pass. One fails: `comprehension-gate.test.ts` `phase3To4Gate.passed` (expected false to be true). Identical on base ad534651 (base run: 542 pass, 1 fail, 25 skipped of 568). Pre-existing, not an epic 54 regression. |
| 7 Storybook           | `npm run test-storybook --workspace=@mandarin/frontend`                                                             | PASS (70 files, 305 tests)                                                                                                                                                                                                        |
| 7 Ledgers             | `npm run check:registry-stories`; `npm run check:module-boundaries`; `npm run check:page-inventory`                 | PASS (each exit 0)                                                                                                                                                                                                                |
| 13 Docs and contracts | `npm run check`                                                                                                     | PASS (exit 0); includes system map, doc links, design parity, spine parity, class catalog, load, solar parity, content validators, closure, env template                                                                          |
| 13 System map         | `npm run check:system-map`                                                                                          | PASS (exit 0)                                                                                                                                                                                                                     |
| 13 Doc links          | `npm run check:doc-links`                                                                                           | PASS (exit 0)                                                                                                                                                                                                                     |
| 13 Env template       | `npm run check:env-template`                                                                                        | PASS (exit 0)                                                                                                                                                                                                                     |
| 24 Screens            | `EPIC=54 npm run e2e:screens --workspace=@mandarin/frontend`                                                        | PASS: 253 frame checks, none failing, at 320, 360 and desktop; frames laid over the build in `verification-artifacts/screens/` (git-ignored)                                                                                      |
| 9 Design audit        | not run                                                                                                             | Parked, 2026-12-13 (`tier2-notes.md`)                                                                                                                                                                                             |
| 11 Frontend audit     | not run                                                                                                             | Skill not run at this close. Owner decision (see Deferrals).                                                                                                                                                                      |
| 12 Backend audit      | not run                                                                                                             | Skill not run at this close. Owner decision (see Deferrals).                                                                                                                                                                      |

Integration setup note: the disposable `pinyinpal_test` was re-seeded from the current `apps/backend/prisma/seed.ts`
before the final run. Before that, the two `readers-parity` translation tests failed because the test database held the
old six passages with no translation; after the re-seed they pass. The container stopped once mid-run and was restarted
with `docker start`; the 20-file "cannot reach the database" run was discarded, and the base comparison was rerun.

**Surface table (re-opened by name at this close).**

| Surface                                | Outcome                                                                                                                                                                                                                                                                                    |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `docs/architecture.md`                 | Verified current for the made-for-you removal (line 124 says the page and route left in 54; the feature folder remains). Readers feature and its endpoints not re-walked line by line.                                                                                                     |
| `README.md`, `apps/*/README.md`        | Verified current: no reference to the made-for-you page or `WordPopover`.                                                                                                                                                                                                                  |
| `docs/guides/`, `docs/knowledge-base/` | Open: `docs/guides/adr/composition-portals-focus.md` still describes `WordPopover` as shipped (dated decision record, not edited here). Open: `docs/guides/getting-started/project-overview.md` feature list omits `first-visit`, `focus`, `session` and `today`. Both flagged, not fixed. |
| `docs/coverage.md`, `docs/README.md`   | Verified current: `check:system-map` passes at HEAD (`docs/README.md` is generated and exempt).                                                                                                                                                                                            |
| Epic and story docs                    | This close record and the epic front-matter updated. Story docs: commit ids already present; not re-opened line by line.                                                                                                                                                                   |
| `.claude/rules/`                       | Verified unchanged in this epic (no rule file in the `ad534651..HEAD` diff).                                                                                                                                                                                                               |

Truth-check: endpoints in the seam contracts (`/v1/readers/passages`, `/v1/readers/passages/:id`) match
`ROUTE_PATTERNS` in `packages/shared-constants/src/index.js`. Modules measured now: 36 folders in `apps/backend/src/modules/`
and 34 in `apps/frontend/src/features/`. Passages come from Prisma (`passage` table, seeded from
`content/seed/phase2/demo-passages.json`, 18 texts and 79 sentences, all with `translation`). Tooling named here is Vitest
and Playwright, both present in `package.json`.

## Decisions

- **Texts, 2026-12-29** — owner: write about 12 short real-life HSK 1-2 texts with translations; translate the six.
- **Old reader extras, 2026-12-29** — owner: generation, bookmarks, recommendations, readiness panel, coachmark and
  handwriting badge leave the screens; their backend stays. "Show pinyin" stays as one added control.
- **Highlight, 2026-12-29** — owner: highlight the sentence being played.
- **Typing, 2026-12-29** — owner: build the frame (type, reveal); practice only, nothing scored or stored.
- **Level, 2026-12-29** — owner: HSK level chips on the list, HSK 1 first, remembered on the device.
- **Report, 2026-12-29** — owner: leave the button out until 57.
- **Hub sheet, 2026-12-29** (owner approved with this plan) — the roadmap says 54 removes it; other screens still use it, so 54 only
  takes the reader off it.

- **Explain, 2026-12-29** — owner accepted the audit recommendation: the word sheet keeps it.
- **Known share, 2026-12-29** — owner: studied words only; a new account reads 0%.
- **Pinyin, 2026-12-29** — owner: "Show pinyin" for everyone, off at open; pills and the pivot panel leave the screen, so
  the reader looks the same in every mode (epic 40's clean-Hanzi switch no longer changes it).
- **Made for you, 2026-12-29** — owner: the page and route are removed; the backend stays.

## Design note

Spine `Box`, `Button`, `Alert`, `Switch`, `TextInput`, `Skeleton`; the shared `Sheet`, `WordSheet` and level chips. No
new spine component. Word buttons are at least 44px high. States per screen are in the stories. Frames approved:
new `read-guest`, `read-loading`, `read-error`, `reader-loading`, `reader-error`, `char-nosave`; changed `read` (level
chips), `reader` (Show pinyin), `typing` (Next), the word sheets (no Report, adds Explain).
