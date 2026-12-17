---
purpose: "Epic 31 pack — ASR Pronunciation & Tone Feedback: goal, scope, seam contracts, story table, acceptance criteria, deferrals, verification-at-close placeholder, design note and design gate decisions"
status: completed
last-verified: 2026-12-17
type: planning
---

# Epic 31: ASR Pronunciation & Tone Feedback

**Status:** completed — M1 (closed 2026-12-17; M2 — vendor scorer + AC4/Q11 record — tracked in 31-1)

**Binding text:** [`docs/planning/epics/epic-31.md`](../../planning/epics/epic-31.md) (wins on conflict);
roadmap row / sequencing / A36 in [`epics-25-49.md`](../../planning/epics-25-49.md); OI-7 in
[`open-items-oi-1-10.md`](../../planning/open-items-oi-1-10.md). A36 (defer on Q11 tightened to tone +
pitch-contour-first) overrides the epic body where they conflict. This pack supersedes the stale
Epic 29 pack docs for the moved stories (29-3, 29-5, 29-6, guest-quota/no-fallback half of 29-7) and
Epic 30 Story 30.7's link clauses; those docs are not edited here. The binding epic's `design spec
TBD` (`docs/planning/epics/epic-31.md:37`) is resolved by this pack's Design note and Design gate
decisions; the planning epic itself is not edited.

## Goal

Ship hybrid F0 + ASR speaking practice (A1 shadowing + A2 read-aloud) with scoring. **M1** builds the
scoring seam, the gate and the speaking UI against a fixture scorer and closes on its own stories;
**M2** wires the vendor scorer, gated on the owner's Q11 validation-pass record (AC4, M2 gate).

## Milestones

- **M1 — seam + gate + speaking UI (closable without Q11):** the scoring seam contract in
  `packages/shared-types` (31 owns it, lands it in its first story — 31-2),
  `ROUTE_PATTERNS.toneGateAttempts = "/v1/tone-gate/attempts"`,
  `ROUTE_PATTERNS.speakingAttempts = "/v1/speaking/attempts"` (owner decision default adopted
  2026-12-17: A1/A2 scoring paths under `/v1/speaking/*`; `/v1/speaking/status` and
  `/v1/speaking/log` stay Epic 37's), `ERROR_MESSAGES.SPEECH_API_LATENCY_EXCEEDED` (504), and
  `toneGateAttemptBudget` in `packages/shared-types` + the per-guest attempt counter in the scoring
  module (the 3+3 daily scoring quota — 3× A1 shadowing + 3× A2 read-aloud — and the
  3-scored-attempt gate sub-cap; 31 owns that counter and consumes no other epic's quota). The moved
  29-3 orchestrator, 29-5 guest attempt budget and 29-6 gate wizard surface; recording/pitch-overlay
  UI + score feedback with a fixture scorer injected through the seam in tests; ephemeral audio; the
  < 1.5 s latency contract with the 504; UI-FIX-07 states; POST idempotency. **Q11 is not an M1 close
  condition.** Story set: 31-2..31-10 (31-6..31-9 completed).
- **M2 — vendor scorer (owner gate: the Q11 record):** 31-1 — wire the shortlisted vendor scorer
  behind the same seam and close AC4 (six-element validation record attached and accepted by the
  owner, OI-7). Until accepted, the §2 premium-AI pair ships conversation-only and the tone gate
  cannot be passed in production — no fallback scoring path exists (AC6). Epics 35/38 close on the
  shipped guard plus fixture gate state.

## Scope

**In:**

- Hybrid F0 + ASR scoring seam (client YIN/WebAudio F0 + ASR phoneme alignment) for A1 shadowing and
  A2 read-aloud; neutral-tone and tone-sandhi handling documented.
- Ephemeral audio (F-02): raw audio streamed over TLS, discarded immediately after the score; no
  storage object, DB blob or cache entry; the score is the only retained artefact.
- Latency contract (PoC-1/F-03): p95 round trip < 1.5 s for an isolated tone pair; above 1.5 s returns
  504 `SPEECH_API_LATENCY_EXCEEDED`.
- Scoring POST idempotency: retry with the same idempotency key returns the stored result with no
  second scoring call and no second quota charge.
- UI-FIX-07: evaluating spinner while the score is in flight (< 1.5 s) and the 504 latency retry
  fallback (same take, same idempotency key) on > 1.5 s / 504, on both the speaking surface and the
  gate wizard drill step — distinct from the guest 4th-attempt self-check guidance.
- Registered recording/pitch-overlay component `PitchRecorder` (spec-first registry entry, shared
  story, closed state set `default, disabled, loading, empty, error, edge`), pitch-contour-first per
  A36 — composed by the gate wizard through the provider slot (`DrillRecorderSlot`, filled by
  `ToneGatePage`).
- A1 shadowing + A2 read-aloud speaking surface at `/learn/speaking` (`?format=shadowing|read-aloud`;
  `SpeakingPage`, 14 registry components + `PitchRecorder`; record/playback + pitch overlay + score
  feedback; RTL integration + mocked-ASR e2e — the only Storybook story is `PitchRecorder`).
- Moved from Epic 29 (2026-12-16): gate scoring orchestrator (sole server-side writer of
  `toneGatePassed`/`toneGatePassedAt`, guest token issuance-on-pass, no fallback, guidance naming
  failing tone pairs); guest attempt budget (≤3 scored attempts inside 3+3; 4th → guest 4th-attempt
  self-check guidance only, never a pass); gate wizard surface at `/learn/tone-gate` (wizard
  archetype, 14 registry components — `Progress` (story folder `ProgressBar`) + step-position text,
  RTL integration + a11y, provider slot filled with `PitchRecorder`); the guest-quota and no-fallback
  half of the 29-7 verification artifact.
- Moved from Epic 30 Story 30.7 (link-only, no guard, Q10 approved 2026-12-15): gate pass CTA links to
  `/learn/goal-router` when `track` is null; router surface links to `/learn/tone-gate` when the gate
  is unpassed; reads existing `GET /v1/tone-gate/status`; no new route; no redirect loops.
- Incoming from Epic 30 (S-16): `GuestGoalChoice.syllabusPreference` narrowed to
  `GoalSyllabusPreference | null` (travels with the gate-wizard story).
- **M2 gate (not the M1 close):** the Q11 validation-pass record
  (`docs/knowledge-base/data/q11-asr-validation.md`, OI-7 six-part record) and its owner acceptance
  gate AC4/M2; M1 closes on its own stories against the fixture scorer.
- Own ASR guest attempt budget contract: `toneGateAttemptBudget` in `packages/shared-types` + the
  per-guest attempt counter in the scoring module (3+3/day — 3× A1 shadowing + 3× A2 read-aloud —
  plus the 3-scored-attempt gate sub-cap); 31 owns that counter and consumes no other epic's quota.
- Speaking A1/A2 scoring route: `ROUTE_PATTERNS.speakingAttempts = "/v1/speaking/attempts"` (A1/A2
  scoring paths under `/v1/speaking/*`; `/v1/speaking/status` and `/v1/speaking/log` stay Epic 37's
  and are not claimed here).

**Out (and receivers):**

- AI-generation quota (`IAIQuota`, `AICallLog` for the AI-generation bucket, conversation and TTS)
  -> epic 34 — ASR's guest attempt budget is 31's own and is not part of 34's quota table.
- Structured logs, health split, metrics/alerting -> epic 33 (soft dependency, debugging only).
- `ActivityEvent` substrate -> epic 32 (not consumed here).
- Guard application to track-specific study queues (`RequireToneGateGuard`) -> epics 35/38.
- Spine promotion of `AudioTransport`/`Waveform`/`ToneContour` -> spine change (not an epic in 25-49).
- Phoneme-level analytics, voice/video calls/avatar, vendor tone-error-rate promise -> not v1
  (measured in-house via Q11).
- Dense-data contract -> epics 36/37 (see Deferrals; premise conflict recorded, not invented here).

**Dependencies (re-measured 2026-12-17):** Epic 29 (completed 2026-12-17) and Epic 30 (completed
2026-12-15) are both shipped — the gate substrate (`PhaseGate.toneGatePassed`/`toneGatePassedAt`,
`GATE_THRESHOLDS.TONE_GATE_MIN_CORRECT_PAIRS = 16`, `RequireToneGateGuard`/`TONE_GATE_REQUIRED`,
`ToneGateTokenService`, `GET /v1/tone-gate/drills`, `GET /v1/tone-gate/status`) and the router
(`/learn/goal-router`, unguarded; the link edit lands in 31-9) exist in code → **no live epic
dependency**. Q11 gates M2 only (an owner exit condition, not an epic); Epic 34's `IAIQuota` no
longer covers ASR — 31 owns `toneGateAttemptBudget` + the per-guest counter. Missing surfaces this
epic owns/adds: the `packages/shared-types` scoring seam contract (`ToneF0Sample`,
`ToneSyllableVerdict`, `ToneScoreVerdict`, `ToneGateFailingPair`, `ToneGateAttemptResponse`,
`toneGateAttemptBudget`), `ROUTE_PATTERNS.speakingAttempts`, the `ToneGateAttempt` Prisma store
(score-only, never audio), the signed guest-identity cookie, the `ToneScorer` seam (`TONE_SCORER`
token; M1 production binding is not-configured → errors, never passes), `POST /v1/tone-gate/attempts`,
`/v1/tone-gate/attempts`, `SPEECH_API_LATENCY_EXCEEDED`, `PitchRecorder`, `/learn/tone-gate` route,
`learn_tone_gate`, `learn_speaking` / `/learn/speaking` route and `SpeakingPage` (with its
page-inventory row).

## Seam contracts

- **`toneGateAttempts` = `POST /v1/tone-gate/attempts`** — declared in `ROUTE_PATTERNS` and OpenAPI
  before documented; `OptionalAuthGuard`; owner-approved 2026-12-14 (Story 29-3). Consumed by the gate
  wizard (31-8); backed by the orchestrator (31-4).
- **Tone-pair scoring seam** — per-drill request (drill id, ephemeral audio over TLS, client F0
  observations from YIN/WebAudio, idempotency key) → per-drill verdict (per-syllable tone verdict,
  score, latency) with 504 `SPEECH_API_LATENCY_EXCEEDED` above 1.5 s. Consumers: orchestrator (31-4),
  speaking surface (31-7). No audio is persisted (F-02).
- **Scoring seam contract (`packages/shared-types`)** — `ToneF0Sample`, `ToneSyllableVerdict`,
  `ToneScoreVerdict`, `ToneGateFailingPair`, `ToneGateAttemptResponse` (status union
  `in_progress | passed | retry | self_check`), `toneGateAttemptBudget`; landed in the first M1 story
  (31-2). Consumers import the type (frontend `features/tone-gate/types`,
  `features/speaking/types`, backend orchestrator).
- **`ToneScorer` seam / fixture scorer** — `TONE_SCORER` injection token + `ToneScorer.score(input)`
  interface; M1 production binding is a not-configured provider (`ScorerUnavailableError` → 503
  `SCORER_UNAVAILABLE`, never a pass); tests inject a fixture scorer through the seam; latency budget
  1500 ms → 504 `SPEECH_API_LATENCY_EXCEEDED`; the ephemeral audio buffer is wiped after the score
  (F-02).
- **Route `POST /v1/speaking/attempts`** — `ROUTE_PATTERNS.speakingAttempts`; `OptionalAuthGuard`;
  multipart fields `format` (`shadowing` | `read-aloud`), `drillId`, `drillIndex`, `totalDrills`,
  `durationMs`, `f0`, `audio`; returns the same `ToneGateAttemptResponse` (A1/A2 speaking scoring).
- **`SPEECH_API_LATENCY_EXCEEDED`** — 504 error code/message in shared constants and OpenAPI;
  consumed by the UI-FIX-07 504 latency retry fallback (31-7) and the gate drill step (31-8); not the
  guest 4th-attempt self-check guidance.
- **Idempotency key** — required on the scoring POST; the stored result is returned on replay, with no
  second scoring call and no second quota charge (F-08). Owned by 31's scoring module: the
  `ToneGateAttempt` result-only store keyed by the `Idempotency-Key` header (never audio); quota
  charge-once is the same record — a replay never adds a scored attempt, so no second count.
- **`PhaseGate.toneGatePassed` / `toneGatePassedAt`** — existing Epic 29 substrate; the orchestrator
  (31-4) is the sole server-side writer; consumed by `RequireToneGateGuard` (Epics 35/38) and
  `GET /v1/tone-gate/status` (31-8, 31-9).
- **Guest gate token** — existing `ToneGateTokenService` (`toneGateToken` HttpOnly cookie,
  `scope: "tone_gate"`, env, 24 h TTL); issued-on-pass by the orchestrator (31-4) only.
- **Guest attempt budget contract** — 31's own contract: `toneGateAttemptBudget` in
  `packages/shared-types` (3× A1 shadowing + 3× A2 read-aloud daily scoring quota + the
  3-scored-attempt gate sub-cap) + the per-guest attempt counter in the scoring module (derived from
  scored `ToneGateAttempt` rows per UTC day, keyed by the signed guest-identity cookie). The 4th
  gate attempt makes 0 scoring calls → guest 4th-attempt self-check guidance only (gate step 4
  `Empty` with the server's next step; never pass, never token, never queue) — distinct from the
  UI-FIX-07 504 latency retry fallback; scored attempts resume after the daily UTC reset
  (S-08/F-14).
- **`PitchRecorder`** — one new registered shared component named `PitchRecorder` (spec-first
  `.github/component-registry.json` row + shared-component story + closed state set `default,
disabled, loading, empty, error, edge`; `hover`, `focus-visible` and `active` are designed
  interaction states, not registry states), pitch-contour-first (visual F0 overlay, A36). The gate
  wizard declares the step-3 provider slot (`DrillRecorderSlot`) and `ToneGatePage` fills it with
  `PitchRecorder`; prop API and states are fixed in the Design note (§3–§4).
- **`GuestGoalChoice.syllabusPreference: GoalSyllabusPreference | null`** — S-16 typing fix (31-8).
- **Route `/learn/tone-gate`** — `learn_tone_gate = learn_page + "/tone-gate"` in `paths.ts`, route in
  `LearnRoutes`, `.github/page-inventory.json` row (`archetype: wizard`, `mode: focus`,
  `measure: wizard`).
- **Route `/learn/speaking`** — `learn_speaking = learn_page + "/speaking"` in `paths.ts`, route
  `speaking` under `<LearnLayout />` in `LearnRoutes.tsx` (unguarded), page container `SpeakingPage`,
  format via `?format=shadowing|read-aloud`; `.github/page-inventory.json` row (`archetype: detail`,
  `mode: focus`, `measure: detail`). Lands with 31-7.
- **Q11 validation record** — `docs/knowledge-base/data/q11-asr-validation.md` (OI-7 six parts:
  per-vendor tone accuracy, F0 reliability matrix, neutral/sandhi, whisper degradation, pre-registered
  safe threshold, per-score cost) — the M2 gate (AC4), not an M1 close condition.

## Stories

| #     | Story                                                             | Milestone | Status    | Commit |
| ----- | ----------------------------------------------------------------- | --------- | --------- | ------ |
| 31-1  | Q11 validation record & vendor scorer wiring (M2 gate)            | M2        | planned   | —      |
| 31-2  | Scoring seam contract, API surface & hybrid F0 + ASR scoring seam | M1        | completed | —      |
| 31-3  | Scoring POST idempotency                                          | M1        | completed | —      |
| 31-4  | Gate scoring orchestrator (moved 29-3, no fallback)               | M1        | completed | —      |
| 31-5  | Guest attempt budget (moved 29-5, 3 scored, 4th guest self-check) | M1        | completed | —      |
| 31-6  | Registered recording/pitch-overlay component (`PitchRecorder`)    | M1        | completed | —      |
| 31-7  | Speaking practice surface — A1 shadowing + A2 read-aloud          | M1        | completed | —      |
| 31-8  | Gate wizard surface `/learn/tone-gate` (moved 29-6) + S-16        | M1        | completed | —      |
| 31-9  | Post-gate router link edit (moved 30.7 link clause)               | M1        | completed | —      |
| 31-10 | M1 verification artifact & close evidence (moved 29-7 half)       | M1        | completed | —      |

## Acceptance criteria

- [x] **AC1** BE: scoring endpoint (auth + guest 3+3/day server-enforced) returns pronunciation/tone
      feedback for A1 + A2. _Verify: backend integration tests (31-2, 31-5, 31-7)._
- [x] **AC2** FE: recording UI (mic, playback, pitch overlay) + score display for both formats; story/e2e
      with mocked ASR. _Verify: shared-component story for 31-6 (`PitchRecorder`) + RTL/e2e for 31-7
      (no page/feature story)._
- [x] **AC3** BE: hybrid seam — client F0 combined with ASR alignment; neutral-tone/tone-sandhi handling
      documented (M1: the seam-level rule set, exercised by the fixture scorer; the vendor failure-mode
      quantification is AC4's M2 record). _Verify: contract tests + doc section (31-2)._
- [ ] **AC4 (M2 gate — not an M1 close condition)** M2 closes only after the Q11 validation-pass
      record is attached (per-vendor tone accuracy, F0 reliability, whisper degradation, safe
      threshold; OI-7) and owner-accepted, and the shortlisted vendor scorer is wired behind the
      `ToneScorer` seam. _Verify: `docs/knowledge-base/data/q11-asr-validation.md` exists + owner
      acceptance (31-1)._
- [x] **AC5** Guest: ASR scoring under the 3+3 demo quota (3× A1 + 3× A2/day; `toneGateAttemptBudget` + per-guest counter) — no unbounded guest cost (L5).
      _Verify: quota-consumption tests + guest surface test (31-5, 31-7)._
- [x] **AC6** BE: orchestrator is sole server-side writer of `toneGatePassed`/`toneGatePassedAt` and has
      no fallback scoring path (scorer unavailable → error, never pass).
      _Verify: DB assertion + scorer-unavailable test (31-4)._
- [x] **AC7** BE: guest attempt budget caps at three scored attempts inside 3+3; 4th attempt makes no
      scoring call and offers the guest 4th-attempt self-check guidance only (never sets pass, issues
      no token, opens no queue); scored attempts resume after daily quota resets and the guest may
      retake the gate.
      _Verify: vendor-call-count test + payload assertion (31-5)._
- [x] **AC8** FE: gate wizard at `/learn/tone-gate` — initials/finals reference, four tones plus neutral,
      20 tone-pair drills, one task per step, resumable, retry guidance naming failing pairs; moved
      30.7 link clauses (`/learn/tone-gate` ↔ `/learn/goal-router`), link-only, no guard.
      _Verify: RTL/a11y matrix + navigation tests (31-8, 31-9)._
- [x] **AC9** BE: ephemeral audio — test asserts no audio object is written (no storage object, no DB
      blob, no cache entry); the score is the only retained artefact. _Verify: no-object test (31-2)._
- [x] **AC10** BE: p95 round trip < 1.5 s for an isolated tone pair (contract test against the fixture
      scorer; the vendor round trip is measured in the Q11 record, M2); a round trip above 1.5 s returns
      504 `SPEECH_API_LATENCY_EXCEEDED` (F-03, PoC-1). _Verify: contract test (31-2)._
- [x] **AC11** FE: UI-FIX-07 — evaluating spinner while the score is in flight (< 1.5 s) and the 504
      latency retry fallback on > 1.5 s / 504 (same take, same idempotency key); gate wizard drill
      step uses the same state. Distinct from the guest 4th-attempt self-check guidance (0 scoring
      calls, never a pass/token/queue). _Verify: RTL state tests (31-7, 31-8)._
- [x] **AC12** BE: scoring POST idempotency — retry with the same key returns the stored result, no
      second scoring call, no second quota charge. _Verify: replay test with call/quota counters (31-3)._
- [x] **S-16** `GuestGoalChoice.syllabusPreference` narrowed to `GoalSyllabusPreference | null`.
      _Verify: `npm run typecheck` (31-8)._
- [x] Edge cases named for every surface: guest, empty, error, loading, offline. _Verify: RTL/a11y
      tests (31-7, 31-8, 31-9)._
- [x] Design note approved by the owner for the speaking UI — owner delegated the design-gate
      decisions to the designer's recommendations, adopted 2026-12-16 (see Design gate decisions).
      _Verify: recorded in this README's Design note and Design gate decisions sections._

## Deferrals

- AI-generation quota (`IAIQuota`/`AICallLog` for conversation/TTS) -> epic 34; ASR's guest attempt
  budget is 31's own.
- Epic 33 structured logs, health split, metrics/alerting (soft dependency) -> epic 33 (debugging only;
  not required for correctness).
- `RequireToneGateGuard` application on track-specific study queues -> epics 35/38 (guard contract is
  shipped; the router stays unguarded per Q10).
- **A36 "#10 dense-data spec" premise conflict** -> owner decision at the Epic 31 design gate
  (2026-12-16): **Option A — accept the live bullet at
  `docs/guides/design/uiux-fundamentals.md:35,41` as the #10 contract**; the full dense-data spec
  stays deferred to epics 36/37 (former `data-density-spec.md` retired 2026-10-31; no spec invented
  here). Options considered at the gate: **A** accept the live bullet (adopted); **B** author the
  dense-data spec first (scope addition, 31-7/31-8 wait); **C** re-scope A36. See Design note §6 and
  Design gate decisions.
- Q11 fail branch (serve overall-pronunciation-only; §2 premium-AI pair ships conversation-only) ->
  M2 owner decision at 31-1; not part of the M1 close (OI-7 acceptance; design gate decision 5);
  not designed here.
- Spine promotion of `AudioTransport`/`Waveform`/`ToneContour` -> spine change (no receiving epic in
  25-49).
- Phoneme-level analytics, voice/video calls/avatar, vendor tone-error-rate promise -> not v1
  (scope non-goals; measured in-house via Q11).
- Design-guide follow-up: the stale "36" epic column in `docs/guides/design/page-archetypes.md` and
  `uiux-fundamentals.md` -> separate guides pass (those files are not edited in this pack).

## Edge cases the stories must survive

- **Guest:** 3 scored attempts inside 3+3; 4th attempt → guest 4th-attempt self-check guidance only
  (no pass, no token, no queue, 0 scoring calls); retake resumes after quota reset; expired guest
  token re-entry.
- **Empty:** no drills returned; no prompts; guest 4th-attempt self-check `Empty` with action slot
  (the server's next step); no recording yet.
- **Error:** mic permission denied; scorer unavailable (error, never pass); 504
  `SPEECH_API_LATENCY_EXCEEDED` (UI-FIX-07 504 latency retry fallback — same take, same idempotency
  key); submit failure; network error.
- **Loading:** evaluating spinner while score is in flight (< 1.5 s); route/status loading;
  double-submit guarded (disabled + loading).
- **Offline:** no false score, no pass, retry/error state, no retained audio; resumable wizard state
  survives a dropped connection.

## Verification (at close)

Measured 2026-12-17 on `epic-31-asr-pronunciation-tone-feedback` — the full evidence table is
[`verification-artifact-31-10.md`](verification-artifact-31-10.md). AC4/Q11 is the M2 record (31-1)
and is not part of this M1 close.

| Gate   | Command                                                                                      | Result                                                                                                            |
| ------ | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Tier 1 | `npm run format:check`                                                                       | PASS — all matched files Prettier-clean                                                                           |
| Tier 1 | `npm run lint`                                                                               | PASS — 0 errors, 30 pre-existing warnings                                                                         |
| Tier 1 | `npm run lint:css --workspace=@mandarin/frontend`                                            | PASS — 0 errors, 6 pre-existing warnings (`SandhiDrill.css`)                                                      |
| Tier 1 | `npm run build`                                                                              | PASS — frontend built; backend tsc build ok                                                                       |
| Tier 1 | `npm run typecheck --workspace=@mandarin/backend`; `npx tsc -b apps/frontend`                | PASS                                                                                                              |
| Tier 1 | `npm run test:full`                                                                          | PASS — backend 99 files / 1023 tests; frontend non-storybook 183 files / 1403 tests                               |
| Tier 2 | `npm run test-storybook --workspace=@mandarin/frontend`                                      | PASS — 41 files / 164 tests                                                                                       |
| Tier 2 | Node 24 full suites: frontend `vitest run --project='!storybook'`; backend `vitest run`      | PASS — frontend 183 files / 1403 tests; backend 99 files / 1023 tests                                             |
| Tier 2 | `npm run check:registry-stories`                                                             | PASS — 40 shared components                                                                                       |
| Tier 2 | `npm run check:module-boundaries`                                                            | PASS — 0 findings                                                                                                 |
| Tier 2 | `npm run check:page-inventory`                                                               | PASS — 23 entries (21 conforms, 2 pre-existing diverges `/learn`, `/learn/basic`)                                 |
| Tier 2 | `npm run design:lint`                                                                        | PASS — 0 errors / 0 warnings / 0 infos                                                                            |
| Tier 2 | `npm run check:doc-links`                                                                    | PASS — 127 current · 127 baseline · 0 new · 0 stale                                                               |
| Tier 2 | `npm run check:design-parity`; `check:spine-parity`; `check:class-catalog`; `check:load`     | PASS — 45 token/var pairs; spine parity; 160 classes up to date; load ok                                          |
| Tier 2 | `npm run check:solar-parity`; `check:closure`; `check:commit-message`                        | PASS — 25/25; 0 dangling; 10 checked / 0 findings / 1 pre-existing warning                                        |
| Tier 2 | `npm run generate:system-map` → `npm run check:system-map`                                   | PASS                                                                                                              |
| Tier 2 | `npm run validate:radical-content` / `validate:grammar-content` / `validate:chengyu-content` | PASS                                                                                                              |
| Tier 2 | `npm run epic:close -- --check --epic 31`; `npm run epic:close -- --check`                   | PASS — 0 findings                                                                                                 |
| Tier 2 | `quality-gates` rows 11–12 (reviewer audit skills)                                           | reviewer skills not run as scripts in this pass; the story verification tables + the artifact record the evidence |

## Design note (UI epics only)

**Authored by the UIUX Designer link, 2026-12-16 (epic-plan Phase 1). Status: owner design-gate decisions adopted 2026-12-16 (see Design gate decisions below).**
This section replaces the README placeholder and owns the component set, state lists, the `PitchRecorder`
contract and the provider slot for both Epic 31 surfaces. The owner design gate for the gate wizard
(2026-12-14, Epic 29 `design-spec.md`) is confirmed unchanged. `provenance: none` on both surfaces
(in-repo exemplars only: `GoalRouterWizard` → wizard; `ReviewView` + `CompletionSlot` → detail; no
External Borrowing Protocol entry).

### 0. Brief check (measured 2026-12-16)

- Every component named by the brief exists in `.github/component-registry.json` or spine with
  `storybook.storyFile` and `storybook.states`, **after two name corrections**: `ProgressBar` → **`Progress`**
  (registry key; spine export; story folder keeps `ProgressBar`) and `EmptyState` → **`Empty`** (registry
  key; spine export; story folder keeps `EmptyState`). The 14-component gate set is unchanged.
- No registered recording / mic / waveform / pitch component exists (`suggest_component "microphone"` →
  found:false); spine-react 0.10.0 exports no `AudioTransport`/`Waveform`/`ToneContour`;
  `ToneContourCard`/`TonePairDrills` are unregistered feature-local components. The one new registered
  shared component is `PitchRecorder` (§3), created in Story 31-6.
- **Tier law (composition law):** every component on both surfaces is **`detail`**. Neither surface has a
  preview row or a peek: a peek is only for a surface with **no task** (ADR-014, the lexical hub); both
  surfaces have a task and a completion point.

---

### 1. Surface A — A1 shadowing + A2 read-aloud speaking UI

| Field                                             | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Route                                             | **`/learn/speaking`** — `learn_speaking = learn_page + "/speaking"` in `apps/frontend/src/shared/constants/paths.ts`; route `speaking` under `<LearnLayout />` in `LearnRoutes.tsx`; page container `SpeakingPage` (`apps/frontend/src/pages/learn/speaking/SpeakingPage.tsx`, thin container → feature surface). **Unguarded** (A25: every Learn route renders for every visitor; guest scoring is enforced server-side by the demo quota, not by a route guard). |
| Format                                            | `?format=shadowing` (A1, default) \| `?format=read-aloud` (A2) — the same URL-param pattern as `/practices/review?type=…&filter=…`. The format is chosen by the inbound link, not a step inside the session (one task per view).                                                                                                                                                                                                                                   |
| Archetype                                         | **`detail`** — `docs/guides/design/page-archetypes.md` §3 ("Speaking / ASR · Focus · `detail` *"; the retired `focus-media` maps to `detail`).                                                                                                                                                                                                                                                                                                                     |
| Mode / measure                                    | `focus` / **`detail`** (620 px, `--page-measure-detail`, `--page-pad`). The word "full-bleed" in the retired `focus-media` block does **not** survive the map to `detail`: a `detail` page is 620 px via `PageShell`; the pitch overlay fills the card width, not the viewport.                                                                                                                                                                                    |
| Page anatomy (page-anatomy law)                   | `LearnLayout` → `PageShell archetype="detail"` → `PageStack size="default"` → (`role="status"` region · `Progress` · `PageHeader` · task `Box variant="card"` · `CompletionSlot`). One `h1` (`PageHeader`), one primary CTA in `CompletionSlot` (last child), no `PageGrid` (no card family). **No page max-width, centring wrapper or page grid in page/feature CSS.**                                                                                            |
| Page-inventory row (lands with the surface, 31-7) | `{ "route": "/learn/speaking", "component": "SpeakingPage", "archetype": "detail", "mode": "focus", "chrome": { "rail": "collapsed", "topbar": "recessed" }, "anatomy": { "shell": "PageShell", "measure": "detail", "gutter": "default", "header": "PageHeader" }, "status": "conforms" }`                                                                                                                                                                        |

**Task anatomy (one prompt per view).**
`PageHeader` eyebrow = format + position ("Shadowing · 3 of 8"); title = the prompt (single `h1`);
description = the instruction ("Listen, then shadow the tone" / "Read aloud").
Inside the task `Box variant="card"` (flat, hairline, no shadow — spine `Card` has no children slot):
a metadata row (`Badge` for format + tone pattern; `Chip` non-interactive syllable labels; model-audio
`Button variant="icon"` with `Icon name="play"`/`"audio"` — the shipped word-audio service, explicit
play, never autoplay), then **`PitchRecorder`** (§3), then the score feedback from the server
(`Box variant="pass"|"fail"` + `Icon` check/cross + text + per-syllable `Chip`s — never colour alone).
`CompletionSlot` holds the only `variant="primary"` (Score / Next / Retry) and ≤2 ghost/icon
secondaries (Back / Exit). Record/stop is `Button variant="control"` (→ `control-active` while
recording) with a text label + `Icon name="mic"`/`"stop"` — the media-control variant from the
archetype's composition map, not a second saturated fill.

#### Component set — Surface A (14 registry components + `PitchRecorder`)

| component                                 | tier (preview/peek/detail) | states                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | exists where                                                                                                                                                                                                         |
| ----------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PageShell`                               | detail                     | default; edge (320px reflow, single column at the 620px measure); interaction/feedback n/a (layout-only)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | registry · `shared/components` · `apps/frontend/src/shared/components/PageShell/PageShell.stories.tsx` · story states `default`, `variant-catalog`, `reading-surface`                                                |
| `PageStack`                               | detail                     | default; edge; interaction/feedback n/a (layout-only)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | registry · `shared/components` · `PageStack/PageStack.stories.tsx` · `default`, `variant-catalog`                                                                                                                    |
| `PageHeader`                              | detail                     | default; with-eyebrow (format · N of M); with-description (instruction); edge (long prompt wraps, 320px); interaction/feedback n/a                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | registry · `shared/components` · `PageHeader/PageHeader.stories.tsx` · `default`, `with-description`, `with-cta`, `with-eyebrow` (CTA slot unused)                                                                   |
| `Progress` _(story folder `ProgressBar`)_ | detail                     | default (session position, 0–100 + `label`); empty (0); loading (value `null` = indeterminate while prompts load); edge                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | registry · `@coji831/spine-react` · `apps/frontend/src/shared/components/ProgressBar/ProgressBar.stories.tsx` · `default`, `empty`                                                                                   |
| `Box`                                     | detail                     | variant-catalog: `card` (task container), `pass` / `fail` (score feedback), `error` (inline error), `dark` / `dark-alt` (prompt block); edge                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | registry · `@coji831/spine-react` · `Box/Box.stories.tsx` · `variant-catalog`                                                                                                                                        |
| `Badge`                                   | detail                     | variant-catalog (`surface`: format, tone pattern); non-interactive                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | registry · `@coji831/spine-react` · `Badge/Badge.stories.tsx` · `variant-catalog`                                                                                                                                    |
| `Chip`                                    | detail                     | variant-catalog (non-interactive `<span>`; per-syllable verdict label with `Icon` + text; no `aria-pressed` — no choice on this surface)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | registry · `@coji831/spine-react` · `Chip/Chip.stories.tsx` · `variant-catalog`                                                                                                                                      |
| `Button`                                  | detail                     | default, hover, focus-visible, active; disabled (no take / evaluating / quota exhausted / no prompt); loading (Score in flight); error n/a                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | registry · `shared/components` · `Button/Button.stories.tsx` · `variant-catalog`, `loading`, `disabled`                                                                                                              |
| `Icon`                                    | detail                     | default (decorative `aria-hidden`), with-title (`role="img"` + `<title>`); new `mic` name added to `ICON_MAP`; non-interactive                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | registry · `shared/components` · `Icon/Icon.stories.tsx` · `default`, `decorative`, `with-title`                                                                                                                     |
| **`PitchRecorder`**                       | detail                     | **default** (populated: target contour + learner F0 overlay + playback + verdict markers); **hover** (record / play / retry); **focus-visible** (≥2px / 3:1 ring); **active** (recording — stop control, live contour); **disabled** (locked / no prompt / evaluating / quota exhausted); **loading** (evaluating spinner, in flight < 1.5 s); **empty** (no take yet / no F0 detected); **error** (mic permission denied, mic unavailable, 504 `SPEECH_API_LATENCY_EXCEEDED` → self-check retry fallback, scorer unavailable, network); **edge** (320px reflow, autoplay blocked, reduced-motion, forced-colors, take cap / discard) | **NEW (31-6)** · registry row §3 · `shared/components` · `apps/frontend/src/shared/components/PitchRecorder/PitchRecorder.stories.tsx` · story states **`default`, `disabled`, `loading`, `empty`, `error`, `edge`** |
| `Spinner`                                 | detail                     | variant-catalog; loading (evaluating state, `hidden` when idle)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | registry · `@coji831/spine-react` · `Spinner/Spinner.stories.tsx` · `variant-catalog`, `loading`                                                                                                                     |
| `CompletionSlot`                          | detail                     | default (one `primary`, ≤2 ghost/icon secondaries, optional `note`); edge (guest lane, long labels); hover/focus-visible/active inherited from its `Button`s                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | registry · `shared/components` · `completion-slot/CompletionSlot.stories.tsx` · `default`, `edge`                                                                                                                    |
| `LoadingScreen`                           | detail                     | default (route / prompt-list loading)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | registry · `shared/components` · `LoadingScreen/LoadingScreen.stories.tsx` · `default`                                                                                                                               |
| `ErrorScreen`                             | detail                     | error (prompt fetch failed; scorer unavailable — never a score or pass; Retry)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | registry · `shared/components` · `ErrorScreen/ErrorScreen.stories.tsx` · `error`                                                                                                                                     |
| `Empty` _(story folder `EmptyState`)_     | detail                     | default (no prompts); with-icon; with-action (no prompts → Back to Learn; guest quota exhausted → the server's next step); non-interactive                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | registry · `@coji831/spine-react` · `apps/frontend/src/shared/components/EmptyState/EmptyState.stories.tsx` · `default`, `with-icon`, `with-action`                                                                  |

**Component state sets follow the registry closed set** (`scripts/check-registry-stories.mjs`
`ALLOWED_STATES`); the interaction states (`hover`, `focus-visible`, `active`) are component CSS
classes + story markup, never registry states. No registry state additions, no page/feature story.

#### Surface state matrix — Surface A (RTL integration + a11y; no story)

| Surface state          | Where it lives                                                                                                                                                                                                                                                                                                                                                                    |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `populated` (default)  | prompt + model audio + `PitchRecorder` idle (target contour shown, no take); Score disabled until a take exists                                                                                                                                                                                                                                                                   |
| `hover`                | `Button`, `Icon`, recorder controls                                                                                                                                                                                                                                                                                                                                               |
| `focus-visible`        | ≥2px / 3:1 ring (`--focus-ring`); on prompt advance and after scoring focus moves to the prompt `h1` (sr-only focus anchor adjacent to `PageHeader`; `PageHeader` keeps no ref API)                                                                                                                                                                                               |
| `active`               | recording: stop control + live F0 contour; `Button` pressed                                                                                                                                                                                                                                                                                                                       |
| `disabled`             | Score until a take exists; record while evaluating or with no prompt; all controls while the quota is exhausted                                                                                                                                                                                                                                                                   |
| `loading` (evaluating) | **UI-FIX-07**: `PitchRecorder loading` + `Spinner` + "Scoring…" in the status region while the score is in flight (< 1.5 s); Score `loading` + `disabled` (double-submit guarded)                                                                                                                                                                                                 |
| `empty`                | no prompts returned (`Empty` with action); no recording yet (`PitchRecorder empty`); no F0 detected (text guidance: "We couldn't hear a clear pitch — try again closer to the mic")                                                                                                                                                                                               |
| `error`                | mic permission denied (guidance + retry); mic unavailable / no device; scorer unavailable (error, never a score or pass); **504 `SPEECH_API_LATENCY_EXCEEDED` → self-check retry fallback** (`PitchRecorder error` + Retry re-submitting **the same take with the same idempotency key**, F-08); network / submit failure (inline `Box variant="error"` + retry or `ErrorScreen`) |
| `offline`              | no false score, no pass; error + retry; the take is discarded (no retained audio, F-02); nothing cached                                                                                                                                                                                                                                                                           |
| `guest`                | server quota state rendered as text (no client counter); quota exhausted → scoring disabled + `Empty` action; guest scoring under the 3+3 demo quota, server-enforced (AC1/AC5)                                                                                                                                                                                                   |
| `edge`                 | 320px reflow; reduced-motion (static contour; motion only from `--transition-*`); forced-colors (contour legible in system colours, dashed/solid survives); autoplay blocked (explicit play); long prompt wrap; keyboard order = visual order                                                                                                                                     |

---

### 2. Surface B — Gate wizard at `/learn/tone-gate` (moved 29-6)

**Confirmed unchanged from the owner-approved 2026-12-14 design gate** (Epic 29 `design-spec.md`):
archetype **`wizard`**, mode **`focus`**, measure **`wizard`** (720 px), chrome rail collapsed /
top-bar recessed, anatomy `stepper` → `step` → `controls`, **`Progress` + step-position text**
(`PageHeader` eyebrow "Step N of 4" + live `role="status"` region), **no spine `Stepper`**, **no local
component registration** (`ToneContourCard` / `TonePairDrills` / `BlueprintStepper` are not registered,
not promoted, not composed), shared-component stories only (no page/feature story), 12 surface states
via RTL integration + a11y, `provenance: none`, route `/learn/tone-gate` (`learn_tone_gate`,
`LearnRoutes`, page-inventory row `archetype: wizard, mode: focus, measure: wizard`),
`GuestGoalChoice.syllabusPreference: GoalSyllabusPreference | null` travels here (S-16).

**What this pack adds:** the provider slot on step 3 is filled by the registered **`PitchRecorder`**
(§3–§4); and the two registry-key name corrections (`Progress` for `ProgressBar`, `Empty` for
`EmptyState`).

#### Component set — Surface B (the approved 14 registry components + `PitchRecorder` via the slot)

| component                                 | tier (preview/peek/detail) | states                                                                                                                                                                                           | exists where                                                                                                                                                             |
| ----------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `PageShell`                               | detail                     | default; variant-catalog; reading-surface; edge (320px) — `archetype="wizard"`                                                                                                                   | registry · `shared/components` · `PageShell/PageShell.stories.tsx` · `default`, `variant-catalog`, `reading-surface`                                                     |
| `PageHeader`                              | detail                     | default; with-description; with-eyebrow ("Step N of 4"); with-cta (unused); edge (long step title)                                                                                               | registry · `shared/components` · `PageHeader/PageHeader.stories.tsx` · `default`, `with-description`, `with-cta`, `with-eyebrow`                                         |
| `PageStack`                               | detail                     | default; variant-catalog; edge                                                                                                                                                                   | registry · `shared/components` · `PageStack/PageStack.stories.tsx` · `default`, `variant-catalog`                                                                        |
| `Progress` _(story folder `ProgressBar`)_ | detail                     | default (step N of 4 + drill sub-progress N of 20); empty (0)                                                                                                                                    | registry · `@coji831/spine-react` · `ProgressBar/ProgressBar.stories.tsx` · `default`, `empty`                                                                           |
| `Box`                                     | detail                     | variant-catalog (`dark` step body; `pass` / `fail` / `error` result; inline validation error); edge                                                                                              | registry · `@coji831/spine-react` · `Box/Box.stories.tsx` · `variant-catalog`                                                                                            |
| `Card`                                    | detail                     | default (steps 1–2 reference blocks, guidance blocks); edge; interactive states n/a                                                                                                              | registry · `@coji831/spine-react` · `Card/Card.stories.tsx` · `default`, `edge`                                                                                          |
| `Badge`                                   | detail                     | variant-catalog (tone number/name, tone-pattern label)                                                                                                                                           | registry · `@coji831/spine-react` · `Badge/Badge.stories.tsx` · `variant-catalog`                                                                                        |
| `Chip`                                    | detail                     | variant-catalog (non-interactive pair/syllable labels; `aria-pressed` only if a choice appears)                                                                                                  | registry · `@coji831/spine-react` · `Chip/Chip.stories.tsx` · `variant-catalog`                                                                                          |
| `Button`                                  | detail                     | default, hover, focus-visible, active; disabled (step incomplete / in flight); loading (Continue / Submit / Retry)                                                                               | registry · `shared/components` · `Button/Button.stories.tsx` · `variant-catalog`, `loading`, `disabled`                                                                  |
| `Icon`                                    | detail                     | default; decorative; with-title (play / check / alert; `mic` added to `ICON_MAP`)                                                                                                                | registry · `shared/components` · `Icon/Icon.stories.tsx` · `default`, `decorative`, `with-title`                                                                         |
| `Spinner`                                 | detail                     | variant-catalog; loading (evaluating; submit)                                                                                                                                                    | registry · `@coji831/spine-react` · `Spinner/Spinner.stories.tsx` · `variant-catalog`, `loading`                                                                         |
| `LoadingScreen`                           | detail                     | default (step / route loading, gate status read)                                                                                                                                                 | registry · `shared/components` · `LoadingScreen/LoadingScreen.stories.tsx` · `default`                                                                                   |
| `ErrorScreen`                             | detail                     | error (scorer unavailable / submit failure + retry; never a pass)                                                                                                                                | registry · `shared/components` · `ErrorScreen/ErrorScreen.stories.tsx` · `error`                                                                                         |
| `Empty` _(story folder `EmptyState`)_     | detail                     | default; with-icon; with-action (no drills returned; guest 4th-attempt self-check guidance; action slot, still passable, no dead end)                                                            | registry · `@coji831/spine-react` · `EmptyState/EmptyState.stories.tsx` · `default`, `with-icon`, `with-action`                                                          |
| **`PitchRecorder`**                       | detail                     | **filled into the step-3 provider slot**: default, hover, focus-visible, active, disabled, loading (evaluating), empty, error (mic denied / 504 self-check retry), edge — identical to Surface A | **NEW (31-6)** · via `DrillRecorderSlot` (§4) · `shared/components/PitchRecorder/PitchRecorder.stories.tsx` · `default`, `disabled`, `loading`, `empty`, `error`, `edge` |

**Surface state matrix — Surface B (the approved 12 states stand):** `default`, `hover`,
`focus-visible`, `active`, `selected`, `disabled`, `submitting`, `pass`, `fail`, `empty`, `error`,
`edge` — RTL integration + a11y; no page/feature story. Reconciled detail: **`submitting`** on step 3
includes the UI-FIX-07 evaluating spinner (< 1.5 s) and, on 504 `SPEECH_API_LATENCY_EXCEEDED`, the
self-check retry fallback inside the filled slot (same take, same idempotency key); **`empty`** covers
no drills returned and the guest 4th-attempt self-check guidance (0 scoring calls; never a pass, token
or queue); **`error`** adds network/offline (no false score, no retained audio; the resumable wizard
state survives a dropped connection); **`edge`** adds 320px reflow, mic denied, autoplay blocked,
resumable "Drill N of 20", guest attempt 3/4, expired guest token re-entry.

---

### 3. Registered recording/pitch-overlay component — `PitchRecorder`

**Decision: one new registered shared component. Neither `ToneContourCard` nor `TonePairDrills` is promoted.**

Justification from the measured tree (2026-12-16):

- `ToneContourCard` / `TonePairDrills` live at `apps/frontend/src/features/foundations/components/tones/`
  — feature-owned; **not in `.github/component-registry.json`**; not in
  `apps/frontend/src/shared/components/index.tsx`; no story; no closed state set.
- Different job: `ToneContourCard` renders a **static** 5-point contour from `ToneDefinition` plus an
  `onPlay(pinyin)` button; `TonePairDrills` renders a list of pairs with dict-vs-spoken pinyin plus
  `onPlay` and takes the foundations `TonePairDrill[]` + `loadingPinyin: string | null`. Neither has mic
  capture, F0 extraction, a learner contour, take playback, an evaluating state or an error state.
- They colour through `TONE_COLORS` (`features/foundations/utils/pinyinUtils.ts`, hex literals), not
  tokens; a shared component must read `var(--…)` tokens.
- Measured: **zero** `getUserMedia` / `MediaRecorder` / `AudioContext` / YIN code in
  `apps/frontend/src` — there is no capture code to promote; the only audio code is the shipped TTS
  word-audio service (`shared/services/audio`, `IAudioService.fetchWordAudio`).
- The 2026-12-14 gate resolved: no local component registration; those components are not registered
  or used on the gate surface. Promoting one would fork a feature component into shared, keep a
  non-token colour path, and still not supply the capture contract. They stay where they are.

**Name:** `PitchRecorder`. Not `AudioTransport`, `Waveform` or `ToneContour` (absent from spine-react
0.10.0 — never invented, never fake spine exports; no spine promotion).
**Location:** `apps/frontend/src/shared/components/PitchRecorder/PitchRecorder.tsx` + `.css` +
`.stories.tsx`; exported from `apps/frontend/src/shared/components/index.tsx` (local barrel only; no
spine re-export).

**Split (stories render props):**

- `PitchRecorder` — presentational + natively interactive. Renders the contour instrument from props
  (target contour, learner F0 overlay, per-syllable verdict markers, playback, record/stop controls,
  evaluating spinner, error + retry fallback) and calls callbacks. A story needs no microphone and no
  WebAudio; it renders props.
- `usePitchCapture` (`apps/frontend/src/shared/hooks/usePitchCapture.ts`) — the reusable stateful
  behaviour: `getUserMedia` → `AudioContext` → MediaRecorder take + client YIN/WebAudio F0 extraction →
  `PitchTake`; releases the stream and discards the take on stop / discard / unmount (F-02). Covered by
  unit/RTL tests, not a story.
- F0 extraction, scoring and pass logic are **not** in the component: it emits the take; the surface or
  wizard owns the POST, the idempotency key and the server-driven verdict (no client score/pass
  computation).

**API / props** (the TS type in `PitchRecorder.tsx` is the source of truth; the registry mirrors no props):

```ts
export type PitchContourPoint = { t: number; level: number }; // 0–5 pitch levels, normalised
export type PitchSample = { tMs: number; hz: number | null }; // client YIN/WebAudio F0 observations
export type PitchVerdict = {
  syllables: Array<{
    index: number;
    tone: 1 | 2 | 3 | 4 | 5;
    verdict: "pass" | "fail";
    label: string;
  }>;
  summary: string; // server text (never computed here)
};
export type PitchTake = {
  takeId: string; // one identity per recording; the parent sends it as the Idempotency-Key (F-08)
  audio: Blob; // ephemeral — never persisted, cached or stored (F-02)
  f0: PitchSample[]; // the client leg of the hybrid seam
  durationMs: number;
};
export type PitchRecorderError = {
  code:
    | "MIC_PERMISSION_DENIED"
    | "MIC_UNAVAILABLE"
    | "SPEECH_API_LATENCY_EXCEEDED"
    | "SCORER_UNAVAILABLE"
    | "NETWORK";
  message: string; // server error contract text when present
};

export type PitchRecorderProps = {
  /** Target contour drawn under the learner's contour (pitch-contour-first, A36). */
  target: PitchContourPoint[];
  /** Prompt metadata, rendered as text. */
  prompt: { pinyin: string; tonePattern?: string };
  /** The current take (parent-owned) or null when nothing is recorded yet. */
  take: PitchTake | null;
  /** True while the scoring POST is in flight (< 1.5 s) — UI-FIX-07 evaluating spinner. */
  evaluating?: boolean;
  /** Server verdict for the current take; null until scored. */
  verdict?: PitchVerdict | null;
  /** Mic / network / 504 error; SPEECH_API_LATENCY_EXCEEDED renders the self-check retry fallback. */
  error?: PitchRecorderError | null;
  /** Lock all capture controls (no prompt / step locked / quota exhausted / evaluating). */
  disabled?: boolean;
  /** Capture leg emits the take once on stop; the parent owns submit + idempotency. */
  onTake: (take: PitchTake) => void;
  /** UI-FIX-07 retry: re-submit the same take with the same Idempotency-Key (F-08). */
  onRetry?: () => void;
  /** Drop the take and re-record (audio discarded, F-02). */
  onDiscard: () => void;
};
```

**Closed state set.**

- Registry `storybook.states` (closed to `ALLOWED_STATES`): **`default`, `disabled`, `loading`,
  `empty`, `error`, `edge`** → story exports `Default`, `Disabled`, `Loading`, `Empty`, `Error`, `Edge`.
- Designed interaction states (component CSS + story markup, **not** registry states): `:hover`,
  `:focus-visible` (≥2px / 3:1 ring), `:active` (recording), `[disabled]` — every state is a class.
- `default` = populated instrument (target contour + learner F0 overlay + playback + verdict markers);
  `disabled` = locked / no prompt / evaluating / quota exhausted; `loading` = evaluating spinner in
  flight (< 1.5 s); `empty` = no take yet / no F0 detected (text guidance); `error` = mic permission
  denied, mic unavailable, 504 `SPEECH_API_LATENCY_EXCEEDED` (self-check retry fallback), scorer
  unavailable, network; `edge` = 320px reflow, autoplay blocked, reduced-motion, forced-colors, take
  cap / discard.

**Registry row (spec-first — `.github/component-registry.json`, no `props` block):**

```json
"PitchRecorder": {
  "description": "Recording + pitch-contour-first F0 overlay + playback for one spoken prompt. Captures mic audio via WebAudio, extracts client F0 (YIN), draws the learner contour over the target contour, plays back the ephemeral take, and hands the take (takeId + audio + F0 samples + duration) to the parent. No scoring, no pass computation, no persistence (F-02). Composes spine Box/Spinner and shared Button/Icon; the gate wizard fills its step-3 provider slot with this component.",
  "importPath": "shared/components",
  "variants": [],
  "tokens": ["--card", "--canvas", "--hairline", "--edge-control", "--edge-danger", "--ink-1", "--ink-2", "--ink-3", "--ink-quiet", "--accent-fill", "--accent-ink", "--accent-tint", "--color-success", "--color-error", "--focus-ring", "--md-tone-contour-bg", "--md-tone-contour-axis", "--space-xs", "--space-sm", "--space-md", "--space-lg", "--size-touch", "--transition-fast"],
  "storybook": {
    "storyFile": "apps/frontend/src/shared/components/PitchRecorder/PitchRecorder.stories.tsx",
    "states": ["default", "disabled", "loading", "empty", "error", "edge"]
  }
}
```

**Story location (the only story; no page or feature story):**
`apps/frontend/src/shared/components/PitchRecorder/PitchRecorder.stories.tsx` (`title: "Shared/PitchRecorder"`).
Every state renders from props (`target`, `take`, `verdict`, `evaluating`, `error`, `disabled`); no
mic, no WebAudio, no fetch, no router, no store.

**Pitch-contour-first rendering (A36):** target contour = **dashed** line in `--ink-2`; learner contour
= **solid** line in `--accent-ink`; grid/axis = `--md-tone-contour-bg` / `--md-tone-contour-axis`;
per-syllable verdict = `Icon` check/cross + `--color-success` / `--color-error` + **text label**
(never colour alone); a text legend ("Target — — / You ——") and the server `summary` carry the same
information as the SVG (the SVG is `aria-hidden`). No new token, no `--md-tone-1..5` decoration.

**Icons:** add `mic` (and `alert` if used for the error state) to `ICON_MAP` in
`apps/frontend/src/shared/components/Icon/Icon.tsx` — the sanctioned icon set; never an inline Lucide or
SVG in the component, never emoji.

---

### 4. Provider slot — how the gate wizard fills step 3

The slot is **owned by the gate wizard** (not by `PitchRecorder`): the wizard never imports
`PitchRecorder` directly, so its RTL state matrix runs with a stub recorder (jsdom has no microphone).

```ts
// features/tone-gate/ — the wizard owns this contract.
export type DrillRecorderSlotProps = {
  drill: { id: string; pairText: string; pinyin: string; tonePattern: string };
  target: PitchContourPoint[]; // the drill's reference contour
  take: PitchTake | null;
  evaluating: boolean; // UI-FIX-07: POST in flight (< 1.5 s)
  verdict: PitchVerdict | null;
  error: PitchRecorderError | null; // SPEECH_API_LATENCY_EXCEEDED → self-check retry fallback
  disabled: boolean;
  onTake: (take: PitchTake) => void; // wizard stores the take, owns submit + idempotency key
  onRetry: () => void; // re-POST the same take with the same Idempotency-Key (F-08)
  onDiscard: () => void; // drop the take + re-record (audio discarded, F-02)
};
export type DrillRecorderSlot = (props: DrillRecorderSlotProps) => ReactNode;
```

- `ToneGateWizard` takes **`recorderSlot: DrillRecorderSlot`** — required, no built-in fallback
  recorder (mirrors "no fallback").
- `ToneGatePage` (the `/learn/tone-gate` route container) is the **provider**: it passes a thin adapter
  (`features/tone-gate/components/PitchRecorderSlot.tsx`) that maps the slot props 1:1 onto
  `<PitchRecorder target prompt take evaluating verdict error disabled onTake onRetry onDiscard />`.
- Step 3 renders the slot for the current drill; the per-drill vs aggregate submit is 31-2/31-4's
  contract (the slot is per-drill and agnostic).
- Tests: wizard RTL integration passes a stub slot; one integration test wires the real `PitchRecorder`
  with mocked `getUserMedia`/`AudioContext` behind the slot.

---

### 5. A11y (WCAG 2.2 AA) and fundamentals

- **Focus ring** ≥2px, ≥3:1 (`--focus-ring`), on `:focus-visible`, every variant — including the
  recorder's record/stop/play/retry and the `CompletionSlot` buttons.
- **Targets:** `--size-touch` (28px, SC 2.5.8) minimum for every control; the primary CTA ≥44px.
- **Status without focus move:** one `role="status"` / `aria-live="polite"` / `aria-atomic="true"`
  region in the page column (prompt position, "Scoring…", verdict summary, quota state); mic/error
  guidance as status/alert. Focus moves only on a prompt/step change, to the `h1` via a feature-owned
  sr-only focus anchor adjacent to `PageHeader` (same pattern as `GoalRouterWizard`).
- **Native element first:** record/stop/play/retry/next are `Button` (native `<button>`); no keydown
  double-fire; no `div[role="button"]`.
- **Non-colour:** dashed vs solid contour + legend + text; verdict = `Icon` + text + `Box variant`
  (`pass`/`fail`); status colours paired with text.
- **Forced-colors:** the F0 overlay is a custom-drawn indicator → a
  `@media (forced-colors: active)` block (contours in system colours, dash pattern preserved, legend
  text kept).
- **Reduced motion:** static contour (redraws by sampling, no pulsing/glow); motion only from
  `--transition-*` / `--duration-*` tokens, honoured at the token layer.
- **Reflow:** 320px, no horizontal scroll; long prompts wrap; the SVG scales (`viewBox`).
- **Fundamentals:** #1 token pairs only · #2 existing type utilities, no new size · #3 status via
  `pass`/`fail`/`error` roles, no tone-ramp decoration · #4 `gap-*` on `PageStack`, nesting tightens ·
  #5 flat `Box variant="card"` (hairline, no shadow), depth budget 1 · #6 one task, one prompt, one
  primary CTA, one saturated fill per viewport · #7 page-anatomy law + fixed data-resilient shell ·
  #8 `ReviewView` stays the `detail` golden template · #9 squint test: prompt `h1` → contour → next
  action · #10 premise conflict (§6) · #11 no portal needed; `useFocusTrap` (ADR-013) if ever needed,
  no Radix · #12 `provenance: none`. **AI-slop:** no gradient/glass/glow/backdrop/confetti/emoji, no
  resting amber shadow, no decorative motion, no `!important`, no hardcoded colour/spacing/font-size/
  duration/z-index. Machine half at implementation: `npm run design-audit` (`design-audit:foundation`),
  `npm run check:registry-stories`, `npm run check:page-inventory`, `npm run check:design-parity`, axe
  WCAG 2.2 `runOnly` on the stories.

---

### 6. Premise conflict — A36 "#10 dense-data spec" (owner decision: Option A adopted 2026-12-16; no spec invented)

**Measured:** the file A36 names (`data-density-spec.md`) was retired 2026-10-31; no dense-data spec
exists in the tree. The contract survives only as the bullet at
`docs/guides/design/uiux-fundamentals.md:35` (fundamental #10 row: "Deferred to epics 36/37
(speaking/HSK timed); pre-write the browse-index dense spec (row-height tokens, `tabular-nums` utility,
status via `--success/error/warning/info` only)") and `:41` ("#10 data density — the dense row/column
contract: `tabular-nums`, status-via-roles, the `reports`/timed-scan composition. (The former
`data-density-spec.md` was retired 2026-10-31; the contract now lives here.)"). A36
(`docs/planning/epics-25-49.md:188-192`) says the speaking UI "must consume the pre-written #10
dense-data spec rather than inventing it."

**What this note does not do:** it does not invent the dense-data spec, row-height tokens, a
`tabular-nums` utility or a status colour set. The speaking surface is a `detail` Focus task at 620 px,
one prompt per view — no dense table or scan pattern applies (page-archetypes §0 rule 5: never stack
dense grids in a Focus surface). Where the live bullet does apply, this note honours only its wording:
status via role tokens (`--color-success` / `--color-error` / `--color-warn`) and never colour alone;
counts are text; no dense row/column component is composed.

**Owner decision at this design gate (one of):**

- **A — accept the live bullet as the contract (designer recommendation).** `uiux-fundamentals.md:35,41`
  is the whole of #10 in force; the surfaces comply as above; the full dense-data spec stays deferred
  to epics 36/37. Record an A36 clarification that "consume the pre-written #10 dense-data spec" reads
  as "the live #10 contract (`uiux-fundamentals.md:35,41`)". No new doc, no new token.
- **B — author the dense-data spec first.** A new spec doc (row-height tokens, `tabular-nums` utility,
  status-via-roles) is written and owner-approved before 31-7/31-8; both stories wait for it. This is a
  scope addition (a story plus a token-addition path through DESIGN.md/globals.css parity) not in the
  Epic 31 story table today.
- **C — re-scope A36.** Amend A36 in `epics-25-49.md` to drop the "#10 spec" clause for Epic 31,
  leaving the deferral to epics 36/37 intact.

The owner adopted **Option A** at the design gate on 2026-12-16 (see Design gate decisions); the design above assumes **A**.

---

### 7. Not used / must not be invented

- **Spine `Stepper`** — not adopted, not re-exported (design gate 2026-12-14).
- **`AudioTransport`, `Waveform`, `ToneContour`** — absent from spine-react 0.10.0, not in the
  registry, not invented; no spine promotion (out of scope).
- **`ToneContourCard`, `TonePairDrills`, `BlueprintStepper`** — local foundations components; not
  registered, not promoted, not composed on either surface.
- **`Card` on the speaking surface** — spine `Card` has no children slot; the task container is
  `Box variant="card"`.
- **`GuestUpsell`** — not used (design gate decision 3).
- **`RadioGroup`, `Modal`, `Tabs`, `Skeleton`, `PageGrid`** — not needed.
- No page/feature story; no page shell; no page-scoped layout; no new token or measure; no client
  pass/score computation; no audio persistence (F-02).

---

## Design gate decisions

**ADOPTED 2026-12-16 — the owner delegated the design-gate decisions to the UIUX Designer's
recommendations.**

1. **A36 "#10 dense-data spec" — Option A.** Accept the live bullet at
   `docs/guides/design/uiux-fundamentals.md:35,41` as the #10 contract; the full dense-data spec stays
   deferred to epics 36/37. No new doc, no new token (Design note §6).
2. **Speaking route — `/learn/speaking`.** `learn_speaking = learn_page + "/speaking"`, `SpeakingPage`,
   archetype `detail` / mode `focus` / measure `detail` (620 px), format via
   `?format=shadowing|read-aloud`, page-inventory row (Design note §1).
3. **Guest quota-exhausted CTA — `Empty` action slot.** The speaking surface and the gate show the
   server's next step in the `Empty` action slot; no `GuestUpsell`.
4. **Mocked scoring seam before Q11 — allowed.** 31-6/31-7/31-8 may build and story against a mocked
   scoring seam while the Q11 record is absent; no tone-grading copy until Q11 passes.
5. **Q11 fail branch — owner decision at 31-1.** Not designed here (Deferrals).
