---
purpose: "Story 48-7 - end-to-end suite across router, tone gate, both loops, writing, reader, pivot and bridge (AC1), with the flag revert proof (AC2)"
status: planned
last-verified: 2026-12-22
type: story
---

# Story 48-7: End-to-end suite

**Status:** planned

## Requirement

**As a** platform owner, **I want** one suite that walks the whole learner chain on a seeded learner, **so that** a broken step fails the release gate instead of reaching a learner.

The chain: router, tone gate, both loops, writing, reader, pivot, bridge (binding AC1). The frontend already runs three end-to-end scripts through `apps/frontend/package.json` (`"e2e": "node e2e/writing-practice-320.e2e.mjs && node e2e/assistant-panel.e2e.mjs && node e2e/exam-prep.e2e.mjs"`), and `@vitest/browser-playwright` is a dev dependency (`apps/frontend/package.json:54`). The tool choice is made in this story and must come from those.

### Acceptance criteria

- [ ] One suite traverses every step of the chain on a seeded learner and fails if any step is unreachable (AC1).
- [ ] The suite walks the guest path of the router, review and reader.
- [ ] Turning each flag off returns the prior behaviour with no orphaned rows (AC2).

### Rules

- A tool that is not in `package.json` is not added without the `add-a-gate` procedure.

## Verification

| Command                                                 | Result  |
| ------------------------------------------------------- | ------- |
| `npm run e2e --workspace=@mandarin/frontend`            | planned |
| `npm run test-storybook --workspace=@mandarin/frontend` | planned |

## Status

- Commits: none yet.
- Not done / limitations: planned. Needs 48-4 for the flag revert step.
