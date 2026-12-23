---
purpose: "Story 48-11 - goal-router design-gate browser capture of /learn/goal-router, the Epic 30 incoming item (the design doc already exists)"
status: planned
last-verified: 2026-12-22
type: story
---

# Story 48-11: Goal-router design-gate capture

**Status:** planned

## Requirement

**As a** platform owner, **I want** the goal-router screen captured in a browser against its design spec, **so that** the Epic 30 design gate is closed with evidence.

The route is `apps/frontend/src/router/LearnRoutes.tsx:64` (`goal-router`, mounting `GoalRouterPage`). The design doc exists at `apps/frontend/src/features/goal-router/docs/design.md`, so this story is capture only; the earlier "design.md absent" premise is stale.

### Acceptance criteria

- [ ] A browser capture of `/learn/goal-router` is recorded and compared with the design doc.
- [ ] Any deviation is either fixed or recorded as a named limitation.

### Rules

- The capture tool comes from repo tooling (the `@vitest/browser-playwright` dev dependency or the e2e scripts). The choice is made in the story.
- The capture is saved inside the epic 48 pack. The repo-root `verification-artifacts/` folder is gitignored and is not used.

## Verification

| Command                                     | Result  |
| ------------------------------------------- | ------- |
| browser capture (tool chosen in this story) | planned |
| `npm run design:lint`                       | planned |

## Status

- Commits: none yet.
- Not done / limitations: planned. The capture tool is not yet chosen.
