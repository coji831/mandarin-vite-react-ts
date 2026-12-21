---
purpose: "Story 44-08 — Verification artifact: Guardian rejection evidence, AC1–AC6 truth-check against the code, Tier 2 gate record"
status: planned
last-verified: 2026-12-21
type: planning
---

# Story 44-08: Verification artifact

**Status:** planned

## Requirement

**As a** reviewer, **I want** one record that shows the Guardian rejects what it should and that each AC is true in the code, **so that** the close is checkable without rerunning the work.

The artifact is `docs/epics/epic-44/verification-artifact-44-08.md`, following the pattern of `docs/epics/epic-43/verification-artifact-43-10.md`.

### Acceptance criteria

- [ ] The artifact records Guardian rejection test evidence from 44-02 and 44-03.
- [ ] Every AC1–AC6 claim is checked against the code: `ROUTE_PATTERNS` verbatim, module folder names and counts re-measured.
- [ ] Tier 2 gate results are recorded in the epic README's verification table at close.

### Rules

- No Co-authored-by trailer and no AI-attribution footer.
- No model identifier in the artifact.
- Do not run `ship-pr` from this story.

## Verification

| Command                                              | Result                                 |
| ---------------------------------------------------- | -------------------------------------- |
| `npm run check:doc-links`                            | planned; filled at build               |
| `npm run check:system-map`                           | planned; filled at build               |

## Status

- Commits: none yet.
- Not done / limitations: all of it; planned.
