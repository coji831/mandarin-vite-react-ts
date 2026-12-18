---
purpose: "Story 35-13 — public read-only GET /v1/goal-router/preview, deterministic standard_hsk LoopPreview provider, provider map with fastCasual null"
status: planned
last-verified: 2026-12-18
type: story
---

# Story 35-13: `LoopPreview` Endpoint + `standard_hsk` Provider

**Status:** planned

## Requirement

**As a** backend engineer, **I want** a public read-only preview endpoint serving the deterministic
standard-loop preview, **so that** the goal-router preview step can show the real `standard_hsk` loop
while the `fast_casual` slot stays null for Epic 38.

`ROUTE_PATTERNS.goalRouterPreview` exists (added in 35-1) and OpenAPI has 65 paths today — the
study-queue path landed in 35-5 and `/v1/goal-router/preview` is still undefined in the spec. This
story adds the preview path (65→66; P6; D3).

### Acceptance criteria

- [ ] `GET /v1/goal-router/preview` (`ROUTE_PATTERNS.goalRouterPreview`) public read-only →
      `{ standardHsk: LoopPreview, fastCasual: null }`; OpenAPI path + parity test (66 paths, preview
      defined). _Verify: `goal-router-openapi.test.ts` + controller test._
- [ ] Deterministic `standard_hsk` provider in `modules/goal-router/providers/` (bands + 4–6 samples
      spanning the three bands, one chunk frame, one writing-subset character; no randomness, no
      learner state); provider map `{ standardHsk, fastCasual: null }`. _Verify: provider tests._
- [ ] No write on preview — `PhaseGate.track` unchanged and no `LearnerTrackHistory` row. _Verify:
      integration test (preview-does-not-commit backend half)._
- [ ] 500 envelope on provider failure. _Verify: controller test._

### Rules

- Public route — no auth guard (the wizard is guest-usable); preview carries no user data and issues
  no writes.
- `LoopPreview` types are imported from `packages/shared-types`; no local redeclaration.
- Update the path-count assertions in `goal-router-openapi.test.ts` and
  `study-queue-openapi.test.ts` from 65 to 66 (and the OpenAPI header description), and replace the
  `/v1/goal-router/preview` `undefined` assertion in `goal-router-openapi.test.ts` with a
  preview-defined assertion; add `LoopPreview` and `LoopPreviewResponse` schemas.
- Epic 38 registers the real `fast_casual` adapter — do not build it here.

## Verification

| Command                                           | Result                    |
| ------------------------------------------------- | ------------------------- |
| `npm run typecheck --workspace=@mandarin/backend` | pending — filled at close |
| `npm test` (changed)                              | pending — filled at close |
| `npm run format:check:changed`                    | pending — filled at close |

## Status

- Commits: —
- Not done / limitations: `fastCasual` stays `null` until the Epic 38 adapter.
