---
purpose: "Story 31-1 — Q11 validation record & de-gate evidence (blocking AC4; OI-7 six-part record; vendor path, pre-registered threshold, latency baseline; #10 dense-data premise escalation)"
status: planned
last-verified: 2026-12-16
type: story
---

# Story 31-1: Q11 Validation Record & De-Gate Evidence

**Status:** planned

## Requirement

**As a** product owner, **I want** the Q11 validation-pass record committed and accepted, **so that**
Epic 31's tone-grading product gate (AC4) is objective, pre-registered and falsifiable.

Context: the record does not exist in the tree (no `docs/knowledge-base/data/q11-asr-validation.md`);
AC4 makes it blocking and OI-7 keeps Epic 31 blocked until it exists.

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
- [ ] The A36 "#10 dense-data spec" premise conflict is recorded as an escalation: the former
      `data-density-spec.md` was retired 2026-10-31 and only the summary bullet at
      `docs/guides/design/uiux-fundamentals.md:35,41` remains (deferred to epics 36/37); no spec is
      invented.

### Rules

- Blocking gate: stories depending on the vendor choice / threshold record (31-2, 31-3, 31-4, 31-5)
  do not ship vendor behavior or thresholds before owner acceptance; 31-6/31-7/31-8 may build against a
  mocked scoring seam but do not claim tone grading.
- If Q11 fails the pre-registered threshold, tone grading is not served; the feature serves
  overall-pronunciation-only / conversation-only per owner decision (no post-hoc threshold).
- Measured, not narrative: every figure carries its dataset/method; no vendor tone-error-rate claim.
- Does not modify production code; depends on the owner-side parallel Q11 run only.

## Verification

| Command                                                                    | Result  |
| -------------------------------------------------------------------------- | ------- |
| Record exists at `docs/knowledge-base/data/q11-asr-validation.md` (review) | not run |
| `npm run check:doc-links`                                                  | not run |
| Owner acceptance recorded (OI-7)                                           | not run |

## Status

- Commits: none yet — planned
- Not done / limitations: all (blocking Q11 record absent from the tree)
