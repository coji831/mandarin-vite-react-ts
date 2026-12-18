---
purpose: "Story 36-3 — trace-and-self-grade canvas over CharacterStrokePlayer with freehand overlay"
status: planned
last-verified: 2026-12-19
type: story
---

# Story 36-3: Trace-and-Self-Grade Canvas

**Status:** planned

## Requirement

**As a** learner, **I want** to trace a subset character, reveal the reference and self-grade, **so that**
handwriting is practised rather than watched.

Reuses `CharacterStrokePlayer`; adds the trace and grade layer, no second hanzi-writer wrapper.

### Acceptance criteria

- [ ] Trace cycle runs for a subset character: ghost trace, animated guide, freehand, reference reveal, `needs_practice` / `got_it` self-grade. _Verify: component test + e2e._
- [ ] Grade calls the rating route from 36-2 with the chosen `mode` and `self_grade`. _Verify: integration test with mocked API._
- [ ] No stroke-coordinate validation in the path. _Verify: test asserting the absence._
- [ ] Wizard archetype: one step visible, `Progress` + text, one CTA. _Verify: page-inventory check._

### Rules

- Components are not stored state holders; state lives in a hook (`frontend-component-architecture`).
- Animated guide honours `prefers-reduced-motion`.
- Forced-colors block on the guide and the grade control.
- No `apiClient` call from the component.

## Verification

| Command                         | Result  |
| ------------------------------- | ------- |
| `npm run test:frontend`         | pending |

## Status

- Commits: pending
- Not done / limitations: none
