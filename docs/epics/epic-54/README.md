---
status: in-progress
last-verified: 2026-12-30
type: epic
---

# Epic 54: Reading

**Status:** in-progress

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
| 54-2 | Read list                       | completed | c0d102b0, 0dcf13f5, e1115721 |
| 54-3 | Reader                          | completed | dbe738fd                     |
| 54-4 | Word and character sheets       | completed | ba07b2a2, d05901ef           |
| 54-5 | Pinyin typing                   | completed | 12ef991c                     |
| 54-6 | Read step in the daily run      | completed | 463f2f1d                     |
| 54-7 | Screen check                    | completed | 57e825a7, 2983bc65           |

## Acceptance criteria

- [ ] A guest and a signed-in learner open a text, tap a word, hear it and finish the text on a phone.
- [ ] Every sentence of all 18 texts has a translation; the owner has read the 12 new texts.
- [ ] A finished text counts in Progress and drops the read step for the day.
- [ ] `EPIC=54 npm run e2e:screens --workspace=@mandarin/frontend` passes and every frame is laid over the build.

## Deferrals

- "Report" on the word sheet -> 57 (its screen).
- Removing the lexical hub sheet and its invalid `animation` (`HubSheet.css:15`) -> 57: library, grammar, radical and
  review screens still open it.
- Word-level highlight while audio plays -> not scheduled (no timing data).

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

- 2026-12-30: Story 54-5 (pinyin typing) is committed as 12ef991c "feat(epic-54): pinyin typing practice". The working tree is clean.
- 2026-12-30: The 54-5 frontend-engineer subagent reported "completed" but its final report was missing for a time; it was waiting on its own background work. Treated as a stalled subagent. It reported later, after the owner asked for a check. Its commit is 12ef991c.
- 2026-12-30: Cause of the 54-5 stall: the 54-5 frontend-engineer subagent stalled on a shell command that ran `find /` with `-path "*@coji831/spine-react*" -name package.json -maxdepth 8` (a whole-disk search) plus a grep, to locate the spine-react package and TextInput usage. The owner stopped that command by hand. The subagent then delivered its final report. Its commit 12ef991c is on the branch.
- 2026-12-30: The 54-5 story doc's Commits line is set to 12ef991c.
- 2026-12-30: The owner paused the build after 54-5, then allowed all stories to commit. Story 54-6 is committed as 463f2f1d "feat(epic-54): read step in the daily run"; 54-7 as 57e825a7 "feat(epic-54): screen check for the reading screens" and 2983bc65 "feat(epic-54): reachability and keyboard walk in the screen check".
- 2026-12-30: A wireframe audit of b9bfae8d found the build not ready to merge. Fixed with the owner's approval:
  typing words in clean-Hanzi mode, the radical part of a character, the guest sign-in line, the missing and
  offline text states, the reader, typing and list layouts, four lint errors, three `check` gates and a flaky test.
  The three gates were not failing on `main`.
- 2026-12-30: Lesson: subagents must not run whole-disk searches; locate packages with the repo's node_modules paths only.

## Verification (at close)

| Gate   | Command                | Result |
| ------ | ---------------------- | ------ |
| Tier 2 | `quality-gates` Tier 2 | —      |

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
