---
purpose: "Story 34-7 — TTS generated-audio guest quota (2/day) and tts AICallLog rows on the cache-miss synthesis branch only"
status: completed
last-verified: 2026-12-18
type: story
---

# Story 34-7: TTS Generated-Audio Quota & Logging

**Status:** completed

## Requirement

**As a** guest, **I want** cache-first TTS reads to stay free while generated audio is capped at
2/day, and as the operator I want each synthesis logged as a `tts` vendor call, **so that** voice
cost is bounded and visible.

Covers `POST /v1/tts` (`ROUTE_PATTERNS.ttsAudio`) and passage audio (D14).

### Acceptance criteria

- [x] An optional `AIUsageContext { userId?, guestKey?, idempotencyKey }` threaded from
      `modules/audio/nest/audio-nest.controller.ts` and
      `modules/readers/services/ReadersAudioService.ts` into
      `modules/audio/services/AudioSynthesizer.ts` `synthesizeToPath`. _Verify: unit tests._
- [x] On the **synthesis** branch only: `quota.consume({ feature: "tts", guestKey, userId, idempotencyKey: currentRequestId() })` (charge-once per HTTP request) — denied throws a typed
      quota error mapped to 429 `QUOTA_EXHAUSTED` / `AI_CACHE_ONLY`, before `tts.synthesizeSpeech`.
      _Verify: `AudioSynthesizer` tests (hit vs miss, charge-once via requestId, denial throws before
      the vendor call); controller 429 mapping._
- [x] One `AICallLog` row per synthesized chunk (surface `tts`, zero tokens, `costMicros` from char
      count × `ai.cost.rates.tts.per1kCharsUsd`, guest → `guestspend:` increment); registered users
      have no TTS count cap but the row is still logged. _Verify: writer call assertions._
- [x] Cache **hit**: no consume, no log, no charge. _Verify: hit test (0 consume, 0 row)._
- [x] Integration TTS route test. _Verify: `cd apps/backend && npx vitest run src/modules/audio src/modules/readers`._

### Rules

- The quota check happens before the vendor synthesis; single-flight dedupe (`pathCache.dedupe`)
  must not double-charge — consume sits inside the miss branch after the exists-check; a multi-sentence
  passage charges once per request and logs one row per synthesized chunk.
- A TTS provider error after consume keeps the charge (pre-reserved) and writes a row with
  `ok:false` + `errorCode`.
- Missing guest headers → ip-hash key; Redis absent → memory counter.

## Verification

| Command                                                                                                     | Result                                                                                            |
| ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `cd apps/backend && npx vitest run src/modules/audio src/modules/readers`                                   | Pass — 11 files / 114 tests (incl. `AudioSynthesizer.tts-quota.test.ts` 8, `tts-route.test.ts` 4) |
| `npm run test:full --workspace=@mandarin/backend`                                                           | Pass — 153 files / 1588 tests                                                                     |
| `npm run typecheck --workspace=@mandarin/backend`                                                           | Pass — 0 errors                                                                                   |
| `npm run check:module-boundaries`                                                                           | Pass — 0 violations, naming guard clean                                                           |
| `npm run lint`                                                                                              | Pass — 0 errors (30 pre-existing frontend warnings)                                               |
| `npm run build`                                                                                             | Pass — all workspaces built                                                                       |
| `npm run format:check:changed`                                                                              | Pass — 22 changed files checked, all formatted                                                    |
| `cd apps/backend && npx vitest run src/modules/ai src/nest/guards/__tests__/optional-auth-coverage.test.ts` | Pass — 17 files / 166 tests (optional-auth inventory updated for `AIUsageContext`)                |

## Status

- Commits: `AIUsageContext` + `buildAIUsageContext` in `modules/ai` (exported through the barrel);
  `AudioSynthesizer.synthesizeToPath(text, path, voice?, usage?)` consumes `IAIQuota` (`feature: "tts"`,
  `idempotencyKey` from the usage context / `currentRequestId()`) on the cache-miss branch only before
  `tts.synthesizeSpeech`, writes one `AICallLog` row per chunk (`surface: "tts"`, `task: "tts"`,
  provider `google_tts`, zero tokens, `costMicros` from char count × `ai.cost.rates.tts`), writes an
  `ok:false` row + keeps the charge on a provider error after consume, and rethrows quota
  `HttpException`s untouched (429 `QUOTA_EXHAUSTED` / `AI_CACHE_ONLY`); `AudioService` + `AudioModule`
  thread the AI deps; `AudioNestController` and `ReadersNestController` build the context from the
  request (registered `userId`, guest hash, request idempotency key); `ReadersService` /
  `ReadersAudioService` forward it per sentence and surface a quota `HttpException` as 429 rather than
  masking it as `source: "failed"`; OpenAPI `/v1/tts` and `/v1/readers/passages/{id}/audio` note the
  quota + 429; tests: `AudioSynthesizer.tts-quota.test.ts` (hit vs miss, passage charge-once, denial,
  breaker `AI_CACHE_ONLY`, registered no count cap, provider-error row), `tts-route.test.ts` HTTP
  integration, controller/service/readers audio tests, optional-auth inventory.
- Deviations: added `"tts"` to `AI_TASKS` and `"google_tts"` to `AI_CALL_LOG_PROVIDERS` so the strict
  `AICallLog` writer schema can represent TTS synthesis rows (surface `tts`, task `tts`, provider
  `google_tts`, `promptId: "tts"`, `promptVersion: "v1"`); `schemaValid` mirrors `ok` for TTS rows
  (no structured schema is validated); a passage-audio quota denial now propagates as 429 instead of
  marking every sentence `failed` (per-sentence infra failures stay `source: "failed"`).
- Not done / limitations: TTS wiring only; the breaker trip is 34-8; ASR rows remain epic 31 (no
  vendor seam in 34).
