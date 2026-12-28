---
purpose: "Story 52-7: today notes for skipped steps"
status: active
last-verified: 2026-12-28
type: story
---

# Story 52-7: Today notes for skipped steps

**Status:** completed

## Requirement

**As a** learner who skipped a step, **I want** a reminder on Today, **so that** I can do it when ready.

### Acceptance criteria

- [x] `today-nofocus` shows after Skip and `today-tone-reminder` after Do this later, never for an account with no recorded skip.
- [x] The "Study setup" links under Today are removed, and the signed-in Menu has "Learning goal" (`/start`) and
      "Listening practice" (`/start/tone`).

### Screens

| Screen                | Frame                                                         | Controls (variant · text → target)                     | States  | Value sources      |
| --------------------- | ------------------------------------------------------------- | ------------------------------------------------------ | ------- | ------------------ |
| `today-nofocus`       | title with Menu, notice, plan card, Start, tabs               | secondary · Choose focus -> `start`; primary · Start   | default | `first-run`, focus |
| `today-tone-reminder` | title with Menu, focus toggle, notice, plan card, Start, tabs | secondary · Do it now -> `tone-intro`; primary · Start | default | `first-run`        |

### Rules

- The notes show only on Today's plan view, not on loading, error, offline, resume, back or done.
- One note at a time: carry failed, then focus, then listening. `today-nofocus` draws no focus toggle.
- If `first-run` cannot be read, Today shows with no note.
- `pageReachability.test.tsx` reaches both pages through the Menu.

## Verification

| Command                                                                                                                                                                     | Result                                                         |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `NODE_OPTIONS=--no-experimental-webstorage npx vitest run src/features/first-visit/services src/features/today src/pages/__tests__/Dashboard.test.tsx` (in `apps/frontend`) | pass: 12 files, 91 tests                                       |
| `NODE_OPTIONS=--no-experimental-webstorage npx vitest run src/router/__tests__/pageReachability.test.tsx src/shared/components/AppTopBar` (in `apps/frontend`)              | pass: 3 files, 21 tests                                        |
| `npm run check:page-inventory`                                                                                                                                              | pass: 30 entries (30 conform, 0 diverge)                       |
| `npx eslint` on the touched frontend files (in `apps/frontend`)                                                                                                             | pass, exit 0                                                   |
| `npm run design-audit`                                                                                                                                                      | exit 1 on the repo-wide baseline; no finding in a touched file |

Not run, per the owner's scoped-check rule: `npm run test:full`, the full `npm run check`, and the frontend build.

## Status

- Commits: —
- Not done / limitations: the focus note has no focus toggle, so a learner saves a focus from the start screen it links to. The notes read the skip once per Today mount; a save on another screen shows on the next mount.
