# Story 54-7: Screen check

**Status:** in-progress

## Requirement

**As the** owner, **I want** the 20 screens compared with their frames, **so that** drift is seen before the PR.

Extends `apps/frontend/e2e/screens.e2e.mjs`.

### Acceptance criteria

- [x] `EPIC` is 54; every owned frame has an entry; `read` loses `rebuiltIn: 54` and the sentence-control exemption is removed.
- [ ] The page reachability test reaches `/read/typing` and `/read/:passageId` through buttons.
- [ ] A keyboard walk covers list → reader → word sheet → character sheet → back.

### Rules

- A difference is classed by the table in the roadmap; no exemption names epic 54.

## Verification

Node v26.15.1 for every command.

| Command                                                                      | Result                                                                                       |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `EPIC=54 npm run e2e:screens --workspace=@mandarin/frontend`                 | PASS: 251 checks, 0 failures; exit 0                                                         |
| `npx vitest run src/features/session src/features/readers src/pages src/shared/layouts` | PASS: 79 files, 615 tests                                                                    |
| `npx tsc --noEmit -p apps/frontend`                                          | PASS                                                                                         |
| `npx eslint` on the touched source files (frontend workspace)                | PASS                                                                                         |
| `npx prettier --check` on the touched files                                  | PASS                                                                                         |
| `npm run design-audit`                                                       | 273 errors repo-wide, pre-existing; none in the files this story touched                     |
| `npm run test:full`                                                          | not run                                                                                      |

## Differences from the frames

None open. Frames are unchanged; where the build was wrong it was fixed:

- The reader and typing pages hide the top Menu (`useHideMenu`; `LearnLayout` passes the shell's outlet context down).
- The sentence word buttons are 44px wide as well as high.
- The reader shows its caption "The sentence being played is highlighted."
- "Finish reading", the retry buttons and "Show an easier level" are full width.
- The session step count shows "of 4" for the HSK focus, and an expired sign-in keeps the write step.
- The typing drill starts on 喜欢 (owner decision).
- The word and character lookups treat a 404 as "no card" (the API client rejects with a normalized error, so the services now read `status`).

Harness: `EPIC` reads `EPIC=<n>` (default 54); `SCREEN=id,id` runs a subset; the read list is registered as signed in; the daily stub has the read step (3 minutes); the decomposition and passage detail are stubbed (paths carry an `/api` prefix); the full-width check compares against the button's parent content box and skips level chips; the Menu sheet is the one headed "Menu".

## Status

- Commits: —
- Not done / limitations: the two acceptance criteria above (reachability through buttons, keyboard walk) are not yet in the harness; `test:full` not run; `word-*` and `char-*` `Menu` detection now keys on the sheet heading.
