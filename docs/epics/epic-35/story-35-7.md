---
purpose: "Story 35-7 — PS-02 audio suppression, confusable interleaving (A28(2)), chunk-frame module constant and chunk-drill presentation note"
status: planned
last-verified: 2026-12-18
type: story
---

# Story 35-7: Composer Candidates II — PS-02 Suppression, Confusable Interleaving, Chunk Frames

**Status:** planned

## Requirement

**As a** backend engineer, **I want** the mastery predicate, the A28(2) interleaving scope and the
formulaic chunk frames applied, **so that** mastered spoken items skip beginner audio, confusables
interleave, and chunks appear alongside new vocabulary.

Chunk frames are a typed module constant — no new table, no seed change (D6).

### Acceptance criteria

- [ ] An `audio_spoken` row where `isMastered(row)` is true excludes the item from
      `kind: "audio_intro"` / beginner Pinyin drills only; production prompts remain eligible (AC10).
      _Verify: test on a mastered fixture profile._
- [ ] Interleaving only within phonetic-cluster / homophone groups (`ROUTE_PATTERNS.phoneticClusters`,
      `charactersHomophones`); other items stay blocked; group size 1 unaffected; never crosses bands
      (A28(2)). _Verify: unit tests._
- [ ] `modules/study/data/chunk-frames.ts` (~24 HSK 1–2 frames; validation test that every glyph/word
      exists in the seed and is HSK 1–2) emitted in the listening/speaking band as
      `kind: "chunk_frame"`, ≥ 1 when the band has ≥ 3 items and ~20 % of it (AC12). _Verify: data
      validation test + emitter test._
- [ ] Chunk-drill presentation requirement and the 60–80 h research note recorded in the pack
      README; no API latency test (AC12). _Verify: docs note in
      `docs/epics/epic-35/README.md`._

### Rules

- The < 300 ms figure is a learner-retrieval presentation budget (frame rendered whole, no staged
  word-by-word build), not a server response time and not a gate.
- Empty `audio_intro` pool just shrinks the band; never 500. Interleaving never crosses bands.
- Formulaic chunks are not promoted to a seeded dataset/table in v1.

## Verification

| Command                                           | Result                    |
| ------------------------------------------------- | ------------------------- |
| `npm run typecheck --workspace=@mandarin/backend` | pending — filled at close |
| `npm test` (changed)                              | pending — filled at close |
| `npm run format:check:changed`                    | pending — filled at close |

## Status

- Commits: —
- Not done / limitations: chunk frames are module-local; no seeded dataset in v1.
