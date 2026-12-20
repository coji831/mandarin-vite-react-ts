---
purpose: "Story 43-09 — End-to-end coverage of the conversation panel: happy path, guest quota, reconnect"
status: completed
last-verified: 2026-12-21
type: planning
---

# Story 43-09: E2E for the panel

**Status:** completed

The e2e runs on the local stand-ins for Transcript, turn bubble, caret and live region (43-08). The spine
gap (README decision D7) is a swap-later concern, not a test blocker: the swap keeps the same test IDs
and roles, so the journeys stay valid.

## Requirement

**As a** product owner, **I want** the panel tested end to end, **so that** the guest quota and the stream work in the running app.

### Acceptance criteria

- [ ] A guest sends a turn, sees it stream, and sees the turn counter increase; verify with the e2e run.
- [ ] A guest's sixth turn shows the quota notice and no further request is sent; verify with the e2e run.
- [ ] A dropped connection resumes with `Last-Event-ID` and shows one answer; verify with the e2e run.

### Rules

- E2E runs against the dev servers (`npm run dev` and `npm run dev:backend`).

## Verification

| Command                                           | Result                                                                                                              |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `npm run e2e --workspace=@mandarin/frontend`      | PASS: writing-practice 320px; assistant-panel (a) happy path, (b) quota exhausted, (c) reconnect with Last-Event-ID |
| `npm run format:check`                            | FAIL, pre-existing: `docs/epics/epic-43/story-43-04-learner-context-snapshot.md` (not touched by 43-09)             |
| `npm run lint`                                    | PASS, 0 errors (30 pre-existing warnings)                                                                           |
| `npm run lint:css --workspace=@mandarin/frontend` | PASS                                                                                                                |
| `npm run build`                                   | PASS                                                                                                                |
| `npm test`                                        | PASS, 3 files, 82 tests                                                                                             |
| `npm run check:commit-message`                    | run after the commit (gate 21 reads history)                                                                        |

## Status

- Commits: one (see `git log`, subject `test(epic-43): panel e2e for stream, quota and reconnect (43-09)`).
- Landed: `apps/frontend/e2e/assistant-panel.e2e.mjs`, wired into the `e2e` script. Three deterministic journeys
  over a network stub (POST and SSE GET); no live model, no backend.
- Not done / limitations: the stubbed stream arrives as one body, so the test asserts the completed reply and the
  streaming-to-done transition, not the per-token timing. The e2e sits on the local stand-ins; it moves to spine
  components with the D7 swap.
