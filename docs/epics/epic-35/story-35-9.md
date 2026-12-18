---
purpose: "Story 35-9 — HSK 1 grammar-pattern authoring batch to 60 L1 patterns (validator HSK 1–2 count rule deferred to story 35-10)"
status: completed
last-verified: 2026-12-18
type: story
---

# Story 35-9: Grammar Authoring A — Validator Count Rule + HSK 1 Batch

**Status:** completed

## Requirement

**As a** content engineer, **I want** the HSK 1 patterns authored, **so that** the grammar target
moves toward ≥ 148 HSK 1–2 patterns.

`grammar-patterns.json` held 21 rows (L1 8 · L2 8 · L3 2 · L4 3) and the validator has a minimum of
21 with no cap (P11; D10). This story appends the 52-row HSK 1 batch (L1 8 → 60; file 21 → 73). The
validator's HSK 1–2 count ≥ 148 rule is sequenced into Story 35-10 (see Rules).

### Acceptance criteria

- [x] Validator HSK 1–2 count ≥ 148 rule is **deferred to Story 35-10**, added together with the
      HSK 2 batch; the validator keeps its current min-21 rule here. _Verify:
      `npm run validate:grammar-content` (min-21 rule passes on the 73-row file)._
- [x] HSK 1 patterns reach 60 total including the existing 8; ids continue `gr_0022`… `gr_0073`
      sequential; ≥ 3 examples each (221 examples total); every segment `entityId` resolves in
      `characters.json`/`words.json`; existing 21 rows byte-identical. _Verify: validator run —
      measured L1 60 · L2 8 · L3 2 · L4 3 (73 patterns, 20 relations)._
- [x] `npm run validate:grammar-content` passes. _Verify: validator command._

### Rules

- Sequencing (D10): the validator HSK 1–2 count ≥ 148 rule lands in 35-10 with the HSK 2 batch, so
  the live file never fails the validator mid-epic; 35-9 adds no count rule.
- Same file/shape: `content/seed/phase2/grammar-patterns.json` `patterns[]`; `phase` 2;
  `metadata.family` + `metadata.hskSource` non-empty; ids `/^gr_\d{4}$/`, example ids
  `/^gr_\d{4}_ex[1-9]\d*$/`; segments use `ch_`/`w_` ids.
- Check `apps/backend/scripts/verify/verify-seed-counts.ts` for a pinned grammar count and update it
  with the batch — updated: `grammarHsk1To2` 16 → 68, manifest `grammar-patterns.json` 21 → 73
  (manifest regenerated for the new sha256).

## Verification

| Command                            | Result                                                                                                                                                                                                                                                                       |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run validate:grammar-content` | Pass — `✅ 73 patterns authored (target ≥21)`; `✅ Grammar content valid`; measured split L1 60 · L2 8 · L3 2 · L4 3 (221 examples, 20 relations)                                                                                                                            |
| `npm test` (changed)               | Pass — backend `--changed` 2 files / 17 tests; shared-constants 9 / 73; shared-utils 3 / 82; frontend no changed tests; targeted backend grammar/seed-count suites 4 files / 43 tests (verify-seed-counts, tone-gate-drills-seed, validate-grammar-content, verify-pipeline) |
| `npm run format:check:changed`     | Pass — 10 changed files vs HEAD, 7 checked, 3 skipped as ignored or unknown; every checked file formatted                                                                                                                                                                    |

## Status

- Commits: `feat(story-35-9): author HSK 1 grammar patterns batch` — appended 52 HSK 1 patterns
  (`gr_0022`…`gr_0073`, `phase` 2, `hskLevel` 1, 3–4 examples each, 158 new examples, every segment
  `entityId` resolved from `characters.json`/`words.json`) + 8 natural relations to
  `content/seed/phase2/grammar-patterns.json`; regenerated `content/seed/manifest.json`
  (`grammar-patterns.json` entries 21 → 73, new sha256); updated
  `apps/backend/scripts/verify/verify-seed-counts.ts` (`grammarHsk1To2` 16 → 68, manifest entry 73) + its unit test and `tone-gate-drills-seed.test.ts`; refreshed grammar counts in
  `docs/guides/data/seed-pipeline.md` and `docs/architecture.md`.
- Not done / limitations: HSK 1 batch only. The validator HSK 1–2 count ≥ 148 rule and the HSK 2
  batch (to ≥ 148) + reseed land in Story 35-10; the seed-count gate expects 68 HSK 1–2 grammar rows
  after the 35-10 seed run loads the batch.
