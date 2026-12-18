---
purpose: "Story 36-3 — trace-and-self-grade canvas over CharacterStrokePlayer with freehand overlay"
status: completed
last-verified: 2026-12-19
type: story
---

# Story 36-3: Trace-and-Self-Grade Canvas

**Status:** completed

## Requirement

**As a** learner, **I want** to trace a subset character, reveal the reference and self-grade, **so that**
handwriting is practised rather than watched.

Reuses `CharacterStrokePlayer`; adds the trace and grade layer, no second hanzi-writer wrapper.

### Acceptance criteria

- [x] Trace cycle runs for a subset character: ghost trace, animated guide, freehand, reference reveal, `needs_practice` / `got_it` self-grade. _Verify: component test + e2e._
- [x] Grade calls the rating route from 36-2 with the chosen `mode` and `self_grade`. _Verify: integration test with mocked API._
- [x] No stroke-coordinate validation in the path. _Verify: test asserting the absence._
- [x] Wizard archetype: one step visible, `Progress` + text, one CTA. _Verify: page-inventory check._

### Rules

- Components are not stored state holders; state lives in a hook (`frontend-component-architecture`).
- Animated guide honours `prefers-reduced-motion`.
- Forced-colors block on the guide and the grade control.
- No `apiClient` call from the component.

## Verification

| Command                                                                                                                        | Result                                    |
| ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------- |
| `npx vitest run src/features/writing-practice src/shared/components/CharacterStroke src/pages src/router src/shared/constants` | pass (new 11 tests; touched scopes green) |
| `npm run typecheck`                                                                                                            | pass (0 TS errors)                        |
| `npx eslint` on touched files                                                                                                  | pass (0 errors)                           |
| `npm run check:page-inventory` / `npm run design-audit:foundation`                                                             | pass                                      |

## Status

- Commits: feat(epic-36): trace-and-self-grade canvas
- Not done / limitations: the stroke-data empty/error state is owned by `CharacterStrokePlayer` (its own loading and error overlay); the self-grade is not disabled on a stroke-load failure because the player does not expose readiness. The e2e (36-4) and the subset reachable-set check (36-5) are out of this story.
