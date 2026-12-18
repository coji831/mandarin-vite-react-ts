---
purpose: "Story 34-7 — TTS generated-audio guest quota (2/day) and tts AICallLog rows on the cache-miss synthesis branch only"
status: planned
last-verified: 2026-12-18
type: story
---

# Story 34-7: TTS Generated-Audio Quota & Logging

**Status:** planned

## Requirement

**As a** guest, **I want** cache-first TTS reads to stay free while generated audio is capped at
2/day, and as the operator I want each synthesis logged as a `tts` vendor call, **so that** voice
cost is bounded and visible.

Covers `POST /v1/tts` (`ROUTE_PATTERNS.ttsAudio`) and passage audio (D14).

### Acceptance criteria

- [ ] An optional `AIUsageContext { userId?, guestKey?, idempotencyKey }` threaded from
      `modules/audio/nest/audio-nest.controller.ts` and
      `modules/readers/services/ReadersAudioService.ts` into
      `modules/audio/services/AudioSynthesizer.ts` `synthesizeToPath`. _Verify: unit tests._
- [ ] On the **synthesis** branch only: `quota.consume({ feature: "tts", guestKey, userId, idempotencyKey: currentRequestId() })` (charge-once per HTTP request) — denied throws a typed
      quota error mapped to 429 `QUOTA_EXHAUSTED` / `AI_CACHE_ONLY`, before `tts.synthesizeSpeech`.
      _Verify: `AudioSynthesizer` tests (hit vs miss, charge-once via requestId, denial throws before
      the vendor call); controller 429 mapping._
- [ ] One `AICallLog` row per synthesized chunk (surface `tts`, zero tokens, `costMicros` from char
      count × `ai.cost.rates.tts.per1kCharsUsd`, guest → `guestspend:` increment); registered users
      have no TTS count cap but the row is still logged. _Verify: writer call assertions._
- [ ] Cache **hit**: no consume, no log, no charge. _Verify: hit test (0 consume, 0 row)._
- [ ] Integration TTS route test. _Verify: `cd apps/backend && npx vitest run src/modules/audio src/modules/readers`._

### Rules

- The quota check happens before the vendor synthesis; single-flight dedupe (`pathCache.dedupe`)
  must not double-charge — consume sits inside the miss branch after the exists-check; a multi-sentence
  passage charges once per request and logs one row per synthesized chunk.
- A TTS provider error after consume keeps the charge (pre-reserved) and writes a row with
  `ok:false` + `errorCode`.
- Missing guest headers → ip-hash key; Redis absent → memory counter.

## Verification

| Command                                                                   | Result       |
| ------------------------------------------------------------------------- | ------------ |
| `cd apps/backend && npx vitest run src/modules/audio src/modules/readers` | TBD at close |
| `npm run typecheck --workspace=@mandarin/backend`                         | TBD at close |
| `npm test` (changed)                                                      | TBD at close |
| `npm run check:module-boundaries`                                         | TBD at close |

## Status

- Commits: — (planned — commit lands with the story)
- Not done / limitations: TTS wiring only; the breaker trip is 34-8; ASR rows remain epic 31 (no
  vendor seam in 34).
