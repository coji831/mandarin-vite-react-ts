---
purpose: "Story 51-3: word sheet component opened in the shared Sheet"
status: completed
last-verified: 2026-12-27
type: story
---

# Story 51-3: Word sheet

**Status:** completed

## Requirement

**As a** learner, **I want** to open a word from a session and save it, **so that** I can review it later.

Depends on the shared `Sheet` (`apps/frontend/src/shared/components/Sheet/Sheet.tsx`, epic 50 story 50-3). The `Sheet` is
repo-owned, not spine.

### Acceptance criteria

- [ ] The word sheet opens in the shared `Sheet`: bottom sheet on a phone, side panel on desktop.
- [ ] Frame: word and pinyin with Close on one row, the meaning in this sentence, then Play and Save side by side,
      both `Button` `secondary`.
- [ ] Lookup and save reuse `useWordLookup` and `useSaveWord`; no new save route. Saving, saved, error, offline and
      sign-in states follow `useSaveWord`.
- [ ] Screens covered: `session-word-ni`, `session-word-xihuan`, `session-word-he`, `session-word-cha`, `session-word-ma`.

### Screens

Each sheet has the same frame; the word, pinyin, gloss and title change.

| Screen                | Frame (title row · gloss line · actions)                 | Controls (variant · text → target)                                                                      | States                                                                                                                                          | Value sources                                                                               |
| --------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `session-word-ni`     | 你 nǐ · Close · "you (in this sentence)"                 | `Button` `secondary` "Close" → `session-read`; `Button` `secondary` "Play"; `Button` `secondary` "Save" | Button set: default, hover, focus, pressed, disabled, loading. Save: saving, saved, error, offline, sign-in from `useSaveWord` (owner confirms) | gloss from `useWordLookup`; save through `useSaveWord`; Play through `useAudioItemPlayback` |
| `session-word-xihuan` | 喜欢 xǐhuan · Close · "to like (in this sentence)"       | as above                                                                                                | as above                                                                                                                                        | as above                                                                                    |
| `session-word-he`     | 喝 hē · Close · "to drink (in this sentence)"            | as above                                                                                                | as above                                                                                                                                        | as above                                                                                    |
| `session-word-cha`    | 茶 chá · Close · "tea (in this sentence)"                | as above                                                                                                | as above                                                                                                                                        | as above                                                                                    |
| `session-word-ma`     | 吗 ma · Close · "makes it a question (in this sentence)" | as above                                                                                                | as above                                                                                                                                        | as above                                                                                    |

### Rules

- Consumed by 54 and 57: the component is a seam contract.
- `WordPopover` stays the reader's surface until epic 54 moves it to this sheet.

## Verification

| Command                                                   | Result                                                                                                      |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `npm run test:full`                                       | Pass, exit 0: 367 files / 3727 tests, 310 files / 2507 tests (frontend), srs-core 16 / 16                   |
| `npm run build`                                           | Pass: `tsc -b` and `vite build` for the frontend                                                            |
| `npm run lint`                                            | 0 errors (session files clean)                                                                              |
| `npx prettier --check apps/frontend/src/features/session` | Pass                                                                                                        |
| `npx vitest run src/features/session`                     | 16 passed (hook and component tests, run from apps/frontend with NODE_OPTIONS=--no-experimental-webstorage) |

## Status

- Commits: recorded by `npm run epic:close`.
- Landed: `WordSheet` in `apps/frontend/src/features/session/components/` opens in the shared `Sheet`; state is in `useWordSheet` (composes `useWordLookup`, `useSaveWord`, `useAudioItemPlayback`); Storybook stories for Ready, No definition, Loading and No track.
- Not done / limitations: Save is disabled for a learner with no track, as in the reader. Close is the Sheet header Close (spine Modal), not a separate Button. A lookup error shows a "Try again" button, which the Screens table does not list. No screen route yet (later story).
