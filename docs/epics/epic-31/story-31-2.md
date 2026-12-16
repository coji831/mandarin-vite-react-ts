---
purpose: "Story 31-2 — scoring API surface & hybrid F0 + ASR scoring seam: toneGateAttempts declaration, per-drill scoring, neutral/sandhi, ephemeral audio, latency 504 contract"
status: planned
last-verified: 2026-12-16
type: story
---

# Story 31-2: Scoring API Surface & Hybrid F0 + ASR Scoring Seam

**Status:** planned

## Requirement

**As a** backend engineer, **I want** the per-drill scoring endpoint and hybrid seam (client F0 +
ASR alignment) declared and implemented, **so that** learners get tone/pronunciation feedback for A1
and A2 with no stored audio and a bounded latency contract.

### Acceptance criteria

- [ ] `toneGateAttempts = "/v1/tone-gate/attempts"` (POST, `OptionalAuthGuard`) is declared in
      `packages/shared-constants/src/index.js` `ROUTE_PATTERNS` and in `openapi.yaml` in the same
      commit that adds the endpoint; no other endpoint is invented.
- [ ] Hybrid seam: client F0 observations (YIN/WebAudio) are combined with ASR phoneme alignment; the
      response carries per-drill verdicts (per-syllable tone verdict, score, failing-item identity) for
      A1 shadowing and A2 read-aloud.
- [ ] Neutral-tone and tone-sandhi handling (轻声、三声变调、一/不) is documented and covered by tests.
- [ ] **Ephemeral audio (AC9/F-02):** raw audio is streamed over TLS for scoring and discarded
      immediately after the score; a test asserts no audio object is written (no storage object, no DB
      blob, no cache entry) and the score is the only retained artefact.
- [ ] **Latency contract (AC10/F-03):** a round trip above 1.5 s returns 504
      `SPEECH_API_LATENCY_EXCEEDED` (constant in shared constants + OpenAPI; contract test); the p95
      < 1.5 s baseline is the one measured in the Q11 record (31-1).
- [ ] No fallback scoring path: scorer unavailable/error returns an error, never a pass; no production
      stub/mock scorer.

### Rules

- **Q11 gate (31-1)** on the vendor integration and threshold; **Epic 34 dependency** on quota
  accounting — this story consumes `IAIQuota` only and adds no counter, `AICallLog` or breaker.
- No audio persistence of any kind; the score is the only retained artefact.
- Idempotency behavior is 31-3; the error code `SPEECH_API_LATENCY_EXCEEDED` is shared with 31-7/31-8.
- Threshold constants stay in `GATE_THRESHOLDS`; never inline.

## Verification

| Command                                                                   | Result  |
| ------------------------------------------------------------------------- | ------- |
| Contract tests: neutral/sandhi; no-audio-object; 504 latency contract     | not run |
| `npm run typecheck; npm run lint; npm test --workspace=@mandarin/backend` | not run |

## Status

- Commits: none yet — planned
- Not done / limitations: blocked on 31-1 (Q11 record) for vendor/threshold; quota seam from Epic 34
