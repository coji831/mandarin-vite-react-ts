---
purpose: "Story 31-1 — Q11 validation record & vendor scorer wiring (M2 gate: AC4 is the M2 gated-milestone record, not an M1 close condition; OI-7 six-part record; vendor path, pre-registered threshold, latency baseline; #10 dense-data premise escalation)"
status: planned
last-verified: 2026-12-25
type: story
---

# Story 31-1: Q11 Validation Record & De-Gate Evidence

**Status:** planned

> **Owner decision (2026-12-25):** deferred to its own track. The product audit does not wait for it: tone grading stays not served (`NotConfiguredToneScorer`), and the audit records that as a known, waived gap. Nothing in this story has been built.

## Requirement

**As a** product owner, **I want** the Q11 validation-pass record committed and accepted and the
shortlisted vendor scorer wired behind the same seam, **so that** Epic 31's M2 vendor-scorer
milestone (AC4) is objective, pre-registered and falsifiable.

**Milestone: M2** (stays `planned`). Context: the record does not exist in the tree (no
`docs/knowledge-base/data/q11-asr-validation.md`); AC4 is the M2 gated-milestone record, not an M1
close condition — OI-7 keeps M2 blocked until it exists, and M1 closes without it.

### Acceptance criteria

- [ ] `docs/knowledge-base/data/q11-asr-validation.md` contains all six OI-7 parts: (1) per-vendor tone
      accuracy on an agreed labeled isolated-syllable + word set (not sentence CER) for iFlytek ISE /
      Azure zh-CN / FunASR SenseVoice — tone leg uses a tone-capable path (Azure tone/prosody assessment
      is en-US-only); (2) F0 reliability across the device/browser/mic matrix (desktop Chrome/Firefox/
      Safari + 2 mobile browsers + 2 mic types); (3) neutral-tone + tone-sandhi handling (轻声、三声变调、
      一/不) with documented failure modes; (4) whisper/low-volume degradation quantified; (5)
      pre-registered pedagogically-safe threshold (tone-classification accuracy floor + F0-tone
      agreement bound); (6) per-score cost confirming the $0.12/hr voice cap.
- [ ] The record names the v1 vendor path (Azure baseline → iFlytek specialist → FunASR fallback) and
      the measured p95 round-trip baseline for an isolated tone pair against the < 1.5 s budget (AC10).
- [ ] Owner accepts the pass record (OI-7) — recorded in this pack; AC4 stays unchecked until then.
- [ ] Wire the shortlisted vendor scorer behind the `ToneScorer` seam (`TONE_SCORER` production binding
      replaces the M1 not-configured provider; no fallback scoring path; AC6 stays green).
- [ ] The A36 "#10 dense-data spec" premise conflict is recorded as an escalation: the former
      `data-density-spec.md` was retired 2026-10-31 and only the summary bullet at
      `docs/guides/design/uiux-fundamentals.md:35,41` remains (deferred to epics 36/37); no spec is
      invented.

### Rules

- **M2 gate, not an M1 close condition:** AC4 is the M2 gated-milestone record; M1 (31-2..31-10)
  builds against the fixture scorer and closes without it. Only this M2 story wires the vendor scorer
  (behind the `ToneScorer` seam) and ships vendor behavior/thresholds after owner acceptance.
- Owner-side run, parallel: the Q11 validation record is an owner exit condition, not an epic.
- If Q11 fails the pre-registered threshold, tone grading is not served; the feature serves
  overall-pronunciation-only / conversation-only per owner decision (no post-hoc threshold).
- Measured, not narrative: every figure carries its dataset/method; no vendor tone-error-rate claim.
- The evidence record is docs-only; vendor wiring touches the scoring module only (no fallback path,
  AC6).

## Verification

| Command                                                                    | Result  |
| -------------------------------------------------------------------------- | ------- |
| Record exists at `docs/knowledge-base/data/q11-asr-validation.md` (review) | not run |
| `npm run check:doc-links`                                                  | not run |
| Owner acceptance recorded (OI-7)                                           | not run |

## Status

- Commits: none yet — planned
- Not done / limitations: all (M2 gate — the Q11 record is absent from the tree; M1 closes without it)
