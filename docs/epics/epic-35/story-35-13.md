---
purpose: "Story 35-13 — public read-only GET /v1/goal-router/preview, deterministic standard_hsk LoopPreview provider, provider map with fastCasual null"
status: completed
last-verified: 2026-12-18
type: story
---

# Story 35-13: `LoopPreview` Endpoint + `standard_hsk` Provider

**Status:** completed

## Requirement

**As a** backend engineer, **I want** a public read-only preview endpoint serving the deterministic
standard-loop preview, **so that** the goal-router preview step can show the real `standard_hsk` loop
while the `fast_casual` slot stays null for Epic 38.

`ROUTE_PATTERNS.goalRouterPreview` exists (added in 35-1) and OpenAPI has 65 paths today — the
study-queue path landed in 35-5 and `/v1/goal-router/preview` is still undefined in the spec. This
story adds the preview path (65→66; P6; D3).

### Acceptance criteria

- [x] `GET /v1/goal-router/preview` (`ROUTE_PATTERNS.goalRouterPreview`) public read-only →
      `{ standardHsk: LoopPreview, fastCasual: null }`; OpenAPI path + parity test (66 paths, preview
      defined). _Verify: `goal-router-openapi.test.ts` + controller test._ — Route lives on
      `GoalRouterNestController` with no guard and delegates to `LoopPreviewService`; OpenAPI adds
      `/v1/goal-router/preview` plus `LoopPreview`/`LoopPreviewResponse`/`LoopPreviewBand`/
      `LoopPreviewItem` and bumps the header count to 66; parity tests assert the path key, public
      (no security), 200/500 refs, schema shapes and 66 paths; hermetic HTTP test returns
      `{ standardHsk, fastCasual: null }` without a token.
- [x] Deterministic `standard_hsk` provider in `modules/goal-router/providers/` (bands + 4–6 samples
      spanning the three bands, one chunk frame, one writing-subset character; no randomness, no
      learner state); provider map `{ standardHsk, fastCasual: null }`. _Verify: provider tests._ —
      `StandardHskLoopPreviewProvider` builds the three bands from `STUDY_BAND_BOUNDS` /
      `STUDY_SKILL_MODES` and returns 5 fixed HSK 1–2 samples (chunk frame 你好, audio_spoken word,
      two digital_recognition words, writing-subset character 学/ch_23398 verified against the
      phase-2 seed); provider tests prove determinism (two calls deep-equal, fresh copies) and
      `createLoopPreviewProviderMap` pins `fastCasual: null`.
- [x] No write on preview — `PhaseGate.track` unchanged and no `LearnerTrackHistory` row. _Verify:
      integration test (preview-does-not-commit backend half)._ — DB-backed
      `tests/integration/goal-router-preview.test.ts` pre-creates a `PhaseGate` row with
      `track: "fast_casual"`, calls `GET /api/v1/goal-router/preview` (200, `fastCasual: null`,
      3 bands, 4–6 samples), then asserts `track` is still `"fast_casual"` and zero
      `LearnerTrackHistory` rows exist.
- [x] 500 envelope on provider failure. _Verify: controller test._ — Unit and hermetic HTTP tests
      assert a provider rejection maps to 500 `LOAD_FAILED` with `"Failed to load loop preview"`
      and the `{ code, message, requestId }` envelope.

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

| Command                                                                                                                                      | Result                                                                                                                                 |
| -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run typecheck --workspace=@mandarin/backend`                                                                                            | Pass — `tsc --noEmit`, 0 errors                                                                                                        |
| `cd apps/backend && npx vitest run src/modules/goal-router src/modules/study/__tests__/study-queue-openapi.test.ts`                          | Pass — 8 files / 66 tests                                                                                                              |
| `cd apps/backend && RUN_DB_WRITE_TESTS=1 npx vitest run --config vitest.integration.config.ts tests/integration/goal-router-preview.test.ts` | Pass — 1 file / 1 test (DB-backed preview-does-not-commit)                                                                             |
| `npm test`                                                                                                                                   | Pass — backend 7 files / 61 tests; shared-constants 9 / 73; shared-utils 3 / 82; frontend no changed test files; shared-types no tests |
| `npm run format:check:changed`                                                                                                               | Pass — every changed file is formatted                                                                                                 |
| `npm run lint`                                                                                                                               | Pass — 0 errors (30 pre-existing frontend warnings)                                                                                    |
| `npm run build`                                                                                                                              | Pass — shared-utils + backend + frontend build (exit 0)                                                                                |
| `npm run check:module-boundaries`                                                                                                            | Pass — shared never imports features/modules; naming guard clean                                                                       |
| `npm run check:doc-links`                                                                                                                    | Pass — 127 current · 127 baseline · 0 new · 0 stale (788 scanned)                                                                      |

## Status

- Commits: `feat(story-35-13): add goal router preview endpoint + standard provider`.
- Landed: `GET /v1/goal-router/preview` on `GoalRouterNestController` (public, read-only, 500
  `LOAD_FAILED` envelope); `StandardHskLoopPreviewProvider`, `createLoopPreviewProviderMap`
  (`{ standardHsk, fastCasual: null }`) and `LoopPreviewService` wired through `GoalRouterModule`
  factory DI (`LOOP_PREVIEW_PROVIDER_MAP` token); OpenAPI path + `LoopPreview*` schemas and header
  count 65→66; `goal-router-openapi.test.ts` + `study-queue-openapi.test.ts` updated to 66;
  provider/service/controller/module/HTTP tests; DB-backed preview-does-not-commit integration test.
- Not done / limitations: `fastCasual` stays `null` until the Epic 38 adapter.
