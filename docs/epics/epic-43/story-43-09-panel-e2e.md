---
purpose: "Story 43-09 — End-to-end test of the conversation panel; blocked on the spine change"
status: planned
last-verified: 2026-12-21
type: planning
---

# Story 43-09: E2E for the panel

**Status:** planned

**Blocked:** spine change required for Transcript, turn bubble, streaming caret and streaming live region — owner to raise in spine (README decision D7). Depends on 43-08.

## Requirement

**As a** product owner, **I want** the panel tested end to end, **so that** the guest quota and the stream work in the running app.

### Acceptance criteria

- [ ] A guest sends a turn, sees it stream, and sees the turn counter increase; verify with the e2e run.
- [ ] A guest's sixth turn shows the quota notice and no further request is sent; verify with the e2e run.
- [ ] A dropped connection resumes with `Last-Event-ID` and shows one answer; verify with the e2e run.

### Rules

- E2E runs against the dev servers (`npm run dev` and `npm run dev:backend`).

## Verification

| Command                               | Result                            |
| ------------------------------------- | --------------------------------- |
| `quality-gates` Tier 1 (rows 1-5, 21) | not run — blocked on spine change |

## Status

- Commits: none yet.
- Not done / limitations: all. Blocked on the spine change and on 43-08.
