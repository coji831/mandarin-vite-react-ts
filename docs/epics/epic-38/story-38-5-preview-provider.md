---
purpose: "Story 38-5 — Fast casual preview provider"
status: completed
last-verified: 2026-12-19
type: story
---

# Story 38-5: Fast casual preview provider

**Status:** completed

## Requirement

**As a** goal-router engineer, **I want** a fast_casual loop preview adapter, **so that** the preview endpoint serves both tracks.

Registers into the `fastCasual: null` slot at `loop-preview-provider-map.ts:20`.

### Acceptance criteria

- [x] `FastCasualLoopPreviewProvider` returns the `LoopPreview` contract owned by Epic 35. _Verify: provider test._
- [x] The provider map wires it; `standardHsk` unchanged. _Verify: map test._

### Rules

- Consume the Epic 35 contract; do not extend it. The pivot preview is Epic 40.

## Verification

| Command                                              | Result                                         |
| ---------------------------------------------------- | ---------------------------------------------- |
| `npx vitest run src/modules/goal-router` (backend)   | 8 files, 65 tests pass                         |
| `npx vitest run src/features/goal-router` (frontend) | 9 files, 66 tests pass                         |
| `npm run format:check`                               | pass (`npm run format`, no unexpected changes) |
| `npm run lint`                                       | pass (0 errors, 30 pre-existing warnings)      |
| `npm run lint:css --workspace=@mandarin/frontend`    | pass (0 errors, 6 warnings)                    |
| `npm run build`                                      | pass                                           |
| `npm test`                                           | pass (changed scope)                           |

## Status

- Commits: 07d50f80
- Landed: `FastCasualLoopPreviewProvider` registered in the `fastCasual` slot (80/20/0 from `FAST_CASUAL_BAND_BOUNDS`, four top-200 samples, no writing or grammar item); GET preview serves both real providers over HTTP with no `setTrack` or activity write; a null slot still renders the honest empty state; the wizard integration test renders both cards from the real adapter shape.
- Not done / limitations: none.
