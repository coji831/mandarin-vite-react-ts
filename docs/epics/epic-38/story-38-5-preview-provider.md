---
purpose: "Story 38-5 — Fast casual preview provider"
status: planned
last-verified: 2026-12-19
type: story
---

# Story 38-5: Fast casual preview provider

**Status:** planned

## Requirement

**As a** goal-router engineer, **I want** a fast_casual loop preview adapter, **so that** the preview endpoint serves both tracks.

Registers into the `fastCasual: null` slot at `loop-preview-provider-map.ts:20`.

### Acceptance criteria

- [ ] `FastCasualLoopPreviewProvider` returns the `LoopPreview` contract owned by Epic 35. _Verify: provider test._
- [ ] The provider map wires it; `standardHsk` unchanged. _Verify: map test._

### Rules

- Consume the Epic 35 contract; do not extend it. The pivot preview is Epic 40.

## Verification

| Command        | Result |
| -------------- | ------ |
| `npm run test` | —      |

## Status

- Commits: —
- Not done / limitations: —
