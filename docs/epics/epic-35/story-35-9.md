---
purpose: "Story 35-9 — grammar validator HSK 1–2 count rule (≥ 148) and the HSK 1 grammar-pattern authoring batch"
status: planned
last-verified: 2026-12-18
type: story
---

# Story 35-9: Grammar Authoring A — Validator Count Rule + HSK 1 Batch

**Status:** planned

## Requirement

**As a** content engineer, **I want** the validator to enforce the AC11 count rule and the HSK 1
patterns authored, **so that** the grammar target moves toward ≥ 148 HSK 1–2 patterns.

`grammar-patterns.json` holds 21 rows today (L1 8 · L2 8 · L3 2 · L4 3) and the validator has a
minimum of 21 with no cap (P11; D10).

### Acceptance criteria

- [ ] Validator adds the HSK 1–2 count ≥ 148 rule; existing per-pattern rules kept; unit-tested.
      _Verify: `apps/backend/scripts/__tests__/validate-grammar-content.test.ts`._
- [ ] HSK 1 patterns reach 60 total including the existing 8; ids continue `gr_0022`… sequential;
      ≥ 3 examples each; every segment `entityId` resolves in `characters.json`/`words.json`. _Verify:
      validator run._
- [ ] `npm run validate:grammar-content` passes. _Verify: validator command._

### Rules

- Same file/shape: `content/seed/phase2/grammar-patterns.json` `patterns[]`; `phase` 2;
  `metadata.family` + `metadata.hskSource` non-empty; ids `/^gr_\d{4}$/`, example ids
  `/^gr_\d{4}_ex[1-9]\d*$/`; segments use `ch_`/`w_` ids.
- Count-rule unit tests use fixtures; the live content file satisfies the ≥ 148 rule once 35-10
  completes the HSK 2 batch.
- Check `apps/backend/scripts/verify/verify-seed-counts.ts` for a pinned grammar count and update it
  with the batch.

## Verification

| Command                            | Result                    |
| ---------------------------------- | ------------------------- |
| `npm run validate:grammar-content` | pending — filled at close |
| `npm test` (changed)               | pending — filled at close |
| `npm run format:check:changed`     | pending — filled at close |

## Status

- Commits: —
- Not done / limitations: HSK 1 batch only; the HSK 2 batch to ≥ 148 lands in 35-10.
