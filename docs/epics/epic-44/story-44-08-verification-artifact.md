---
purpose: "Story 44-08 — Verification artifact: Guardian rejection evidence, AC1–AC6 truth-check against the code, Tier 2 gate record"
status: completed
last-verified: 2026-12-21
type: planning
---

# Story 44-08: Verification artifact

**Status:** completed

## Requirement

**As a** reviewer, **I want** one record that shows the Guardian rejects what it should and that each AC is true in the code, **so that** the close is checkable without rerunning the work.

The artifact is `docs/epics/epic-44/verification-artifact-44-08.md`, following the pattern of `docs/epics/epic-43/verification-artifact-43-10.md`.

### Acceptance criteria

- [x] The artifact records Guardian rejection test evidence from 44-02 and 44-03.
- [x] Every AC1–AC6 claim is checked against the code: `ROUTE_PATTERNS` verbatim, module folder names and counts re-measured.
- [ ] Tier 2 gate results are recorded in the epic README's verification table at close.

### Rules

- No Co-authored-by trailer and no AI-attribution footer.
- No model identifier in the artifact.
- Do not run `ship-pr` from this story.

## Verification

| Command                                                                                      | Result                                   |
| -------------------------------------------------------------------------------------------- | ---------------------------------------- |
| `npx vitest run --root apps/backend` (9 Guardian, content, plan, nudge and judge test files) | 9 of 9 files pass, 133 of 133 tests pass |
| `npm run check:doc-links`                                                                    | ok: 0 new, 0 stale (127 baseline pins)   |
| `npm run check:system-map`                                                                   | CHECK PASS                               |
| `npx prettier --check` on the artifact and this story doc                                    | pass                                     |

## Status

- Commits: `docs(epic-44): verification artifact (44-08)` (sha in `git log`).
- Not done / limitations: the Tier 2 gate record is written at `epic-close`, not here. The epic README story table and AC boxes are not updated by this story. The verification artifact lists the deferrals, owner decisions and known limits (section 4 and 5 of the artifact).
