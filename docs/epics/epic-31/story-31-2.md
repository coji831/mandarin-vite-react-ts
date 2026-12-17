---
purpose: "Story 31-2 — scoring seam contract (packages/shared-types) & hybrid F0 + ASR scoring seam (M1): ToneF0Sample/ToneSyllableVerdict/ToneScoreVerdict/ToneGateFailingPair/ToneGateAttemptResponse/toneGateAttemptBudget; toneGateAttempts/speakingAttempts + SPEECH_API_LATENCY_EXCEEDED declarations; ToneScorer seam with M1 not-configured binding + fixture scorer; neutral/sandhi; ephemeral audio; latency 504 contract"
status: planned
last-verified: 2026-12-17
type: story
---

# Story 31-2: Scoring Seam Contract, API Surface & Hybrid F0 + ASR Scoring Seam

**Status:** planned — M1

## Requirement

**As a** backend engineer, **I want** the shared scoring seam contract, the per-drill scoring
endpoints and the hybrid seam (client F0 + ASR alignment) declared and implemented behind a
`ToneScorer` seam, **so that** learners get tone/pronunciation feedback for A1 and A2 with no stored
audio and a bounded latency contract, while M1 builds and tests against a fixture scorer and M2
(31-1) wires the vendor scorer behind the same seam.

### Acceptance criteria

- [ ] **Scoring seam contract (`packages/shared-types`)** — land `ToneF0Sample`,
      `ToneSyllableVerdict`, `ToneScoreVerdict`, `ToneGateFailingPair`, `ToneGateAttemptResponse`
      (status union `in_progress | passed | retry | self_check`) and `toneGateAttemptBudget` as the
      first deliverable (this is the first M1 story, so the contract lands here); consumers import the
      type (frontend `features/tone-gate/types`, `features/speaking/types`, backend orchestrator).
- [ ] `toneGateAttempts = "/v1/tone-gate/attempts"` and `speakingAttempts = "/v1/speaking/attempts"`
      (POST, `OptionalAuthGuard`) are declared in `packages/shared-constants/src/index.js`
      `ROUTE_PATTERNS` and in `openapi.yaml` in the same commit that adds the endpoints;
      `SPEECH_API_LATENCY_EXCEEDED` (504) is declared in `ERROR_MESSAGES` and OpenAPI in the same
      commit; `/v1/speaking/status` and `/v1/speaking/log` are not claimed (Epic 37's); no other
      endpoint is invented.
- [ ] **Route `POST /v1/speaking/attempts`** — multipart fields `format` (`shadowing` | `read-aloud`),
      `drillId`, `drillIndex`, `totalDrills`, `durationMs`, `f0`, `audio`; returns the same
      `ToneGateAttemptResponse` (A1/A2 speaking scoring).
- [ ] **`ToneScorer` seam / fixture scorer** — `TONE_SCORER` injection token + `ToneScorer.score(input)`
      interface; the M1 production binding is a not-configured provider (`ScorerUnavailableError` →
      503 `SCORER_UNAVAILABLE`, never a pass); tests inject a fixture scorer through the seam; the
      vendor wiring lands in M2 (31-1).
- [ ] Hybrid seam: client F0 observations (YIN/WebAudio) are combined with ASR phoneme alignment; the
      response carries per-drill verdicts (per-syllable tone verdict, score, failing-item identity) for
      A1 shadowing and A2 read-aloud.
- [ ] Neutral-tone and tone-sandhi handling (轻声、三声变调、一/不) is documented and covered by the
      seam-level rule set, exercised by the fixture scorer in tests.
- [ ] **Ephemeral audio (AC9/F-02):** raw audio is streamed over TLS for scoring and discarded
      immediately after the score; the ephemeral audio buffer is wiped after the score; a test asserts
      no audio object is written (no storage object, no DB blob, no cache entry) and the score is the
      only retained artefact.
- [ ] **Latency contract (AC10/F-03):** the scorer call runs under an injectable latency budget
      (default 1500 ms); a round trip above the budget returns 504 `SPEECH_API_LATENCY_EXCEEDED`
      (contract test against the fixture scorer); the p95 fixture-scorer contract test asserts
      < 1.5 s for an isolated tone pair (the vendor round trip is measured in the Q11 record, M2).
- [ ] **No fallback scoring path:** scorer unavailable/errors → 503 `SCORER_UNAVAILABLE` (error, never
      a pass); no production stub/mock scorer; no client pass computation.

### Rules

- **M1 builds against the fixture scorer:** no Q11 blocking here — vendor wiring and the threshold
  record are M2 (31-1), behind the same `ToneScorer` seam.
- **Quota is 31's own:** `toneGateAttemptBudget` is the shared contract (31-5 owns the counter); this
  story adds no `IAIQuota`, `AICallLog` or breaker and has no Epic 34 dependency.
- No audio persistence of any kind; the score is the only retained artefact.
- Idempotency behavior and the `ToneGateAttempt` store are 31-3; the error code
  `SPEECH_API_LATENCY_EXCEEDED` is shared with 31-7/31-8.
- Threshold constants stay in `GATE_THRESHOLDS`; never inline.

## Verification

| Command                                                                   | Result  |
| ------------------------------------------------------------------------- | ------- |
| Contract tests: seam contract types; neutral/sandhi; no-audio-object; 504 | not run |
| Contract tests: fixture-scorer 503 unavailable; p95 fixture latency       | not run |
| `npm run typecheck; npm run lint; npm test --workspace=@mandarin/backend` | not run |

## Status

- Commits: none yet — planned
- Not done / limitations: M2 vendor scorer wiring and the Q11 record (31-1); `ToneGateAttempt` store and idempotency (31-3); orchestrator and guest attempt counter (31-4, 31-5)
